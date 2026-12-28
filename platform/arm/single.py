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
    parser.add_argument("--serial", help="NUCLEO ST-LINK virtual COM port")
    parser.add_argument("--chain", action="store_true", help="boot the same Linux via TF-A and U-Boot")
    parser.add_argument("--open-loop", action="store_true", help="Chapter 11: use fixed commands before implementing feedback")
    args = parser.parse_args()
    if not (0 < args.gain <= 2 and abs(args.goal) <= TRAVEL):
        parser.error("Use gain in (0,2] and goal in [-800,800]")

    out = Path("arm/out")
    out.mkdir(exist_ok=True)
    with (out/"axis-uart.csv").open("w", newline="", encoding="utf8") as log:
        board = Bench(args, log)
        try:
            board.boot()
            check(board.limit == TRAVEL, "Restore the 800 mrad DTB")
            last = 0
            print("sample last request limited reply mcu_ms roundtrip_ms")
            due = time.monotonic()
            for k in range(16):
                time.sleep(max(0, due-time.monotonic()))
                begin = time.monotonic()
                due = begin + PERIOD/1000.
                cmd = (900 if k < 8 else -120) if args.open_loop else feedback(args.goal, last, args.gain)
                limited = max(-TRAVEL, min(TRAVEL, cmd))
                board.issue(cmd)
                fields = board.result().split()
                dt = 1000*(time.monotonic()-begin)
                check(len(fields) == 6 and fields[0] == "S" and fields[-1] == "OK"
                      and int(fields[1]) == board.seq and int(fields[2]) == limited, str(fields))
                pos = int(fields[3])
                print(k, last, cmd, limited, pos, fields[4], f"{dt:.2f}")
                last = pos
        finally:
            board.close()


if __name__ == "__main__":
    main()