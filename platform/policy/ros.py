"""ROS 2 Jazzy의 가상 관절 브리지 또는 학습 정책 노드를 독립 실행한다."""
import argparse
import math
import os
import shlex
import subprocess
import time

import rclpy
from rclpy.executors import ExternalShutdownException
from rclpy.node import Node
from sensor_msgs.msg import JointState
from std_msgs.msg import Int32, String
from trajectory_msgs.msg import JointTrajectory, JointTrajectoryPoint

from .model import PERIOD_MS, LIMIT, load, predict


JOINT = "virtual_joint"
MAX_AGE_NS = 120_000_000  # 같은 호스트의 ROS 시계를 기준으로 120 ms


def recent(node, stamp):
    stamp_ns = stamp.sec * 1_000_000_000 + stamp.nanosec
    return 0 <= node.get_clock().now().nanoseconds - stamp_ns < MAX_AGE_NS


def extract(names, values):
    if list(names) != [JOINT] or len(values) != 1:
        raise ValueError("expected one virtual_joint position")
    value = values[0] * 1000
    if not math.isfinite(value) or abs(value) > LIMIT:
        raise ValueError("out of range")
    return round(value)


class Bridge(Node):
    """자식 프로세스의 출력을 기다리는 동안에도 명령 콜백을 처리한다."""

    def __init__(self, process):
        super().__init__("book_joint_bridge")
        self.process = process
        self.pending = b""
        self.command_sub = None
        self.state_pub = self.create_publisher(JointState, "/joint_states", 10)
        self.report = self.create_publisher(String, "/lab/status", 20)
        os.set_blocking(process.stdout.fileno(), False)
        os.set_blocking(process.stdin.fileno(), False)
        self.create_timer(0.005, self.poll)

    def on_command(self, msg):
        if not recent(self, msg.header.stamp) or len(msg.points) != 1:
            self.get_logger().warning("old command or invalid point count")
            return
        try:
            target = extract(msg.joint_names, msg.points[0].positions)
        except ValueError as exc:
            self.get_logger().warning(str(exc))
            return
        data = f"{target}\n".encode("ascii")
        try:
            n = os.write(self.process.stdin.fileno(), data)
        except BlockingIOError:
            self.get_logger().warning("pipe busy, dropping command")
            return
        if n != len(data):
            raise RuntimeError("incomplete pipe write")

    def poll(self):
        try:
            data = os.read(self.process.stdout.fileno(), 4096)
        except BlockingIOError:
            return
        if not data:
            raise RuntimeError("bridge exited, check stderr and run.py --stdio")
        self.pending += data
        while b"\n" in self.pending:
            raw, self.pending = self.pending.split(b"\n", 1)
            self.feedback(raw.decode("utf-8", errors="replace").strip())
        if len(self.pending) > 4096:
            raise RuntimeError("bridge returned an unterminated line")

    def feedback(self, line):
        if line == "READY":
            if self.command_sub is None:
                self.command_sub = self.create_subscription(
                    JointTrajectory, "/joint_commands", self.on_command, 1)
            self.get_logger().info("READY")
            return
        self.report.publish(String(data=line))
        fields = line.split()
        if len(fields) != 6 or fields[0] != "S":
            self.get_logger().warning(line)
            return
        try:
            seq, applied, pos, tick = map(int, fields[1:5])
            if seq < 0 or tick < 0 or abs(pos) > LIMIT or abs(applied) > LIMIT:
                raise ValueError
        except ValueError:
            self.get_logger().warning("invalid status: " + line)
            return
        msg = JointState()
        # MCU tick과 호스트 시계는 원점이 다르다. 원문은 /lab/status에 남긴다.
        msg.header.stamp = self.get_clock().now().to_msg()
        msg.name, msg.position = [JOINT], [pos / 1000.0]
        self.state_pub.publish(msg)
        if fields[5] == "HOLD":
            self.get_logger().info(line)


class Policy(Node):
    def __init__(self, model, args):
        super().__init__("book_learned_policy")
        self.model = model
        self.goal = args.goal
        self.steps = args.steps
        self.flip = args.flip
        self.sent = 0
        self.state = None
        self.next_probe = 0.0
        self.done = False
        self.command_pub = self.create_publisher(JointTrajectory, "/joint_commands", 1)
        self.goal_pub = self.create_publisher(Int32, "/lab/goal_mrad", 10)
        self.create_subscription(JointState, "/joint_states", self.on_state, 1)
        self.create_timer(PERIOD_MS / 1000, self.control)

    def on_state(self, msg):
        try:
            pos = extract(msg.name, msg.position)
        except ValueError as exc:
            self.get_logger().warning(str(exc))
            return
        if recent(self, msg.header.stamp):
            self.state = (msg.header.stamp, pos, time.monotonic())

    def send(self, value):
        msg = JointTrajectory()
        msg.joint_names = [JOINT]
        msg.header.stamp = self.get_clock().now().to_msg()
        msg.points = [JointTrajectoryPoint(positions=[value / 1000.0])]
        self.command_pub.publish(msg)

    def control(self):
        if self.done:
            return
        now = time.monotonic()
        if self.state is None:
            # 관절은 0에서 시작한다. 최초 피드백을 받을 때까지 0만 보낸다.
            if now >= self.next_probe and self.command_pub.get_subscription_count():
                self.send(0)
                self.next_probe = now + 0.25
            return
        stamp, pos, received = self.state
        if now - received >= 0.120 or not recent(self, stamp):
            raise RuntimeError("feedback expired, command stream stopped")
        if self.flip and self.sent == self.flip:
            self.goal = -self.goal
        command = predict(self.model, self.goal, pos)
        self.goal_pub.publish(Int32(data=self.goal))
        self.send(command)
        self.sent += 1
        if self.sent <= 5 or self.sent % 10 == 0 or self.sent == self.flip + 1:
            self.get_logger().info(
                f"step={self.sent} goal={self.goal} pos={pos} command={command} mrad")
        if self.steps and self.sent >= self.steps:
            self.done = True


def close_bridge(process):
    # run.py가 EOF를 받아 자신이 띄운 QEMU를 정리하도록 먼저 기다린다.
    process.stdin.close()
    try:
        process.wait(timeout=5)
    except subprocess.TimeoutExpired:
        process.terminate()
        try:
            process.wait(timeout=3)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait()
    process.stdout.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_subparsers(dest="mode", required=True)
    bridge = modes.add_parser("bridge")
    bridge.add_argument("--bridge", default="python3 -u run.py --stdio")
    policy = modes.add_parser("policy")
    policy.add_argument("--model", default="policy.json")
    policy.add_argument("--goal", type=int, default=600)
    policy.add_argument("--steps", type=int, default=0, help="0이면 계속 실행")
    policy.add_argument("--flip", type=int, default=0, help="N회 명령 뒤 목표 부호 반전")
    args = parser.parse_args()
    if args.mode == "policy":
        if abs(args.goal) > 600 or args.steps < 0 or args.flip < 0:
            parser.error("goal 범위는 ±600, steps와 flip은 0 이상의 정수입니다")
        model = load(args.model)
    node = process = None
    rclpy.init(args=[])
    try:
        if args.mode == "bridge":
            process = subprocess.Popen(shlex.split(args.bridge), stdin=subprocess.PIPE,
                                       stdout=subprocess.PIPE, bufsize=0)
            node = Bridge(process)
            rclpy.spin(node)
        else:
            node = Policy(model, args)
            while rclpy.ok() and not node.done:
                rclpy.spin_once(node, timeout_sec=0.2)
    except (KeyboardInterrupt, ExternalShutdownException):
        pass
    finally:
        if node is not None:
            node.destroy_node()
        if process is not None:
            close_bridge(process)
        rclpy.try_shutdown()


if __name__ == "__main__":
    main()
