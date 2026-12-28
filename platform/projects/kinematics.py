"""Calculate the actual tip position from either recorded serial feedback or a ROS bag."""
import argparse
import csv
import math


def tip(angle_rad, radius):
    if not math.isfinite(angle_rad) or abs(angle_rad) > 1.0:
        raise ValueError("virtual_joint must be within +/-1 rad")
    return radius * math.cos(angle_rad), radius * math.sin(angle_rad)


def offline(filename, radius):
    rows = {}
    with open(filename, newline="", encoding="utf8") as stream:
        for _, origin, line in csv.reader(stream):
            if origin != "AP" or not line.startswith("R S ") or not line.endswith(" OK"):
                continue
            _, _, seq, _, pos, tick, _ = line.split()
            if int(seq) in rows:
                raise ValueError("duplicate feedback")
            rows[int(seq)] = (int(pos)/1000, int(tick))
    if set(rows) != set(range(1,66)):
        raise ValueError("expected 65 unique feedback samples from the standard run")
    print("seq,tick_ms,goal_rad,feedback_rad,x_mm,y_mm,miss_mm")
    worst = 0
    for n, goal in zip([17,33,49,65],[0.0,0.6,-0.6,0.0]):
        actual, ms = rows[n]
        x, y = tip(actual, radius)
        miss = math.dist((x, y), tip(goal, radius))
        ref = 2*radius*abs(math.sin((goal-actual)/2))
        if not math.isclose(miss, ref, abs_tol=1e-7):
            raise ValueError("geometry mismatch")
        print(f"{n},{ms},{goal},{actual},{x:.3f},{y:.3f},{miss:.3f}")
        worst = max(worst,miss)
    print(f"max_miss_mm={worst:.3f} task={'PASS' if worst<=2 else 'OUTSIDE'}")


def replay(radius):
    import rclpy
    from sensor_msgs.msg import JointState
    from rclpy.executors import ExternalShutdownException
    rclpy.init()
    node = rclpy.create_node("tip_monitor")

    def show(msg):
        if list(msg.name)!=["virtual_joint"] or len(msg.position)!=1:
            node.get_logger().warning("expected one virtual_joint")
            return
        try:
            x,y=tip(msg.position[0],radius)
        except ValueError as error:
            node.get_logger().warning(str(error))
            return
        t=msg.header.stamp
        print(f"{t.sec}.{t.nanosec:09d},{x:.3f},{y:.3f}",flush=True)

    node.create_subscription(JointState,"/review/states",show,30)
    try:
        rclpy.spin(node)
    except (KeyboardInterrupt, ExternalShutdownException):
        pass
    finally:
        node.destroy_node()
        if rclpy.ok():
            rclpy.shutdown()


if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--radius",type=float,default=250.0)
    g=p.add_mutually_exclusive_group(required=True)
    g.add_argument("--trace")
    g.add_argument("--ros",action="store_true")
    args=p.parse_args()
    if not math.isfinite(args.radius) or args.radius<=0:
        p.error("radius must be positive and finite")
    if args.ros:
        replay(args.radius)
    else:
        offline(args.trace,args.radius)
