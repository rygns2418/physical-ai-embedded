"""Observe both axes over ROS 2 Jazzy. This interface publishes states only."""
import argparse
import csv
from math import isfinite
import time
import rclpy
from rclpy.node import Node
from rclpy.time import Time
from sensor_msgs.msg import JointState
from .geometry import chain
from .control import PERIOD

TOPIC = "/arm/joint_states"
NAMES = ["shoulder", "elbow"]


def decode(msg):
    if len(msg.name) != 2 or set(msg.name) != set(NAMES) or len(msg.position) != 2:
        raise ValueError("Expected shoulder and elbow")
    ordered = [msg.position[list(msg.name).index(key)] for key in NAMES]
    if any(not isfinite(v) or abs(v) > .8 for v in ordered):
        raise ValueError("Position must be in radians, within ±0.8")
    return tuple(round(1000*q) for q in ordered)


class Publisher(Node):
    def __init__(self):
        super().__init__("arm_states")
        self.tx = self.create_publisher(JointState, TOPIC, 50)
        self.pairs = []

    def wait_for_listener(self):
        end = time.monotonic()+20
        while self.tx.get_subscription_count() == 0:
            if time.monotonic() > end:
                raise RuntimeError("Start the observer in the same ROS domain first")
            rclpy.spin_once(self, timeout_sec=.05)

    def capture(self, device):
        # Estimate the PC time of the shared MCU sample. This is not clock sync.
        start = self.get_clock().now().nanoseconds
        tick, a, b = device.sample_joints()
        stop = self.get_clock().now().nanoseconds
        if stop < start:
            raise RuntimeError("ROS clock moved backwards during a sample")
        stamp = (start+stop)//2
        self.pairs.append((device.frame, tick, start, stop, a, b))
        self.send((a, b), stamp)

    def save_pairs(self, path):
        with path.open("w", newline="", encoding="utf8") as f:
            w = csv.writer(f)
            w.writerow(("frame","mcu_ms","request_ns","reply_ns","pos1","pos2"))
            w.writerows(self.pairs)
        print(path, "joint samples", len(self.pairs))

    def send(self, q, stamp_ns=None):
        msg = JointState()
        stamp = self.get_clock().now() if stamp_ns is None else Time(nanoseconds=stamp_ns)
        msg.header.stamp = stamp.to_msg()
        msg.header.frame_id = "base_link"
        msg.name = NAMES
        msg.position = [k/1000. for k in q]
        self.tx.publish(msg)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--replay", help="CSV of co-sampled joint states, e.g. samples/arm-qemu-states.csv")
    parser.add_argument("--count", type=int, default=108, help="frames to observe")
    args = parser.parse_args()
    rclpy.init(args=[])
    node = Publisher() if args.replay else Node("arm_observer")
    try:
        if args.replay:
            node.wait_for_listener()
            with open(args.replay, newline="", encoding="utf8") as f:
                rows = csv.DictReader(f)
                if not {"frame","mcu_ms","pos1","pos2"}.issubset(rows.fieldnames or []):
                    raise ValueError("Choose a -states.csv from --ros, not the sequential control replies")
                for i, row in enumerate(rows, 1):
                    pair = (int(row["pos1"]), int(row["pos2"]))
                    if int(row["frame"]) != i or max(map(abs,pair)) > 800:
                        raise ValueError("Check the joint frame and positions in mrad")
                    node.send(pair)
                    time.sleep(PERIOD/1000.)
        else:
            n = 0
            def sample(msg):
                nonlocal n
                try:
                    pos = decode(msg)
                except ValueError as exc:
                    node.get_logger().warning(str(exc))
                    return
                tip = chain(pos)[1]
                n += 1
                print(f"{n},{tip[0]:.3f},{tip[1]:.3f}", flush=True)
            node.create_subscription(JointState, TOPIC, sample, 50)
            end = time.monotonic()+60 + args.count*PERIOD/1000.
            while rclpy.ok() and n < args.count:
                if time.monotonic() > end:
                    raise TimeoutError(f"Only received {n} state messages")
                rclpy.spin_once(node, timeout_sec=.2)
    finally:
        node.destroy_node()
        rclpy.shutdown()


if __name__ == "__main__":
    main()
