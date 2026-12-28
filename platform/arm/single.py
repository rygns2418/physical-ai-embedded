"""Compare the sampled outer loop with a single Linux/Zephyr pair."""
import argparse
from pathlib import Path
import time
from .control import feedback, PERIOD, TRAVEL


def main():
    from run import Bench, check
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--elf", default="mcu/build-axis/zephyr/zephyr.elf")
    parser.add_argument("--gain", type=float, default=.65)
    parser.add_argument("--goal", type=int, default=600)
    args = parser.parse_args()
    if not (0 < args.gain <= 2 and abs(args.goal) <= TRAVEL):
        parser.error("Use gain in (0,2] and goal in [-800,800]")
    args.serial = None
    out = Path("arm/out")
    out.mkdir(exist_ok=True)
    with (out/"axis-uart.csv").open("w", newline="", encoding="utf8") as log:
        board = Bench(args, log)
        try:
            board.boot()
            check(board.limit == TRAVEL, "Restore the 800 mrad DTB")
            last = 0
            print("sample last cmd reply mcu_ms roundtrip_ms")
            due = time.monotonic()
            for k in range(16):
                time.sleep(max(0, due-time.monotonic()))
                begin = time.monotonic()
                due = begin + PERIOD/1000.
                cmd = feedback(args.goal, last, args.gain)
                board.issue(cmd)
                fields = board.result().split()
                dt = 1000*(time.monotonic()-begin)
                check(len(fields) == 6 and fields[0] == "S" and fields[-1] == "OK"
                      and int(fields[1]) == board.seq and int(fields[2]) == cmd, str(fields))
                pos = int(fields[3])
                print(k, last, cmd, pos, fields[4], f"{dt:.2f}")
                last = pos
        finally:
            board.close()


if __name__ == "__main__":
    main()