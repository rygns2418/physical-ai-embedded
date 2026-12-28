"""Run the same motion on the PC or on one Linux AP and one Zephyr MCU."""
import argparse
import csv
import json
import math
from pathlib import Path
from .control import PERIOD
from .geometry import plan, TASK
from .learn import expand, predictor
from .motion import rollout, summary, teacher, HEADER


def goal(text):
    try:
        x, y = map(float, text.split(","))
        if math.isfinite(x) and math.isfinite(y):
            return x, y
    except ValueError:
        pass
    raise argparse.ArgumentTypeError("Use two finite coordinates in mm, e.g. 260,60")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--mode", choices=("control", "learned", "int8", "edge"), default="control")
    hw = parser.add_mutually_exclusive_group()
    hw.add_argument("--serial", help="real NUCLEO connected by ST-LINK VCP, e.g. /dev/ttyACM0")
    hw.add_argument("--qemu", action="store_true", help="substitute the LM3S for the physical MCU")
    parser.add_argument("--chain", action="store_true", help="boot via TF-A and U-Boot")
    parser.add_argument("--ros", action="store_true", help="publish live controller states to a ROS 2 listener")
    parser.add_argument("--elf", default="mcu/build-axis/zephyr/zephyr.elf")
    parser.add_argument("--point", action="append", type=goal, help="x,y in mm, repeat for a path")
    parser.add_argument("--steps", type=int, default=24)
    parser.add_argument("--name", help="output prefix under arm/out")
    args = parser.parse_args()
    connected = args.qemu or bool(args.serial)
    if args.chain and not connected:
        parser.error("Select --serial PORT or --qemu for a full boot")
    if args.ros and not connected:
        parser.error("For offline CSV playback use python3 -m arm.ros --replay FILE")
    if args.mode == "edge" and not connected:
        parser.error("edge requires --serial PORT or --qemu")
    if not 2 <= args.steps <= 500:
        parser.error("--steps must be 2..500")
    if args.name and not args.name.replace("-", "").replace("_", "").isalnum():
        parser.error("Use a short name with letters, numbers, hyphen or underscore")
    out = Path("arm/out")
    out.mkdir(exist_ok=True)
    stem = args.name or (("nucleo-" if args.serial else "qemu-" if args.qemu else "pc-") + args.mode)
    try:
        schedule = plan(args.point or TASK, args.steps)
    except ValueError as exc:
        parser.error(str(exc))
    act = teacher
    model = None
    if args.mode != "control":
        try:
            model = json.loads((out/("weights.json" if args.mode == "learned" else "int8.json")).read_text())
        except FileNotFoundError:
            parser.error("Run python3 -m arm.learn first")
        act = predictor(model if args.mode == "learned" else expand(model))
    if connected:
        from .board import Boards
        with (out/f"{stem}-uart.csv").open("w", newline="", encoding="utf8") as log:
            dev = Boards(log, args.elf, args.mode == "edge", model, args.serial, args.chain)
            node = None
            try:
                if args.ros:
                    from .ros import Publisher, rclpy
                    rclpy.init(args=[])
                    node = Publisher()
                    node.wait_for_listener()
                    dev.observe = node.capture
                dev.boot()
                if dev.edge:
                    act = dev.infer
                rows = []
                for row in rollout(schedule, act, dev):
                    rows.append(row)
                if node:
                    node.save_pairs(out/f"{stem}-states.csv")
                print("period_ms", PERIOD, "late_frames", dev.late, "ARM64_matches", dev.parity)
            finally:
                dev.close()
                if node:
                    node.destroy_node()
                    rclpy.shutdown()
    else:
        rows = list(rollout(schedule, act))
    path = out/f"{stem}.csv"
    with path.open("w", newline="", encoding="utf8") as stream:
        w = csv.writer(stream)
        w.writerow(HEADER)
        w.writerows(rows)
    print(path, "samples", len(rows))
    print("end_errors_mm, peak_error_mm", summary(rows))


if __name__ == "__main__":
    main()
