"""Use chapter 12's controller and the actual replies as teaching demonstrations."""
import argparse
import csv
from math import isclose, isfinite
from pathlib import Path

from .geometry import HOME, plan, TASK
from .motion import rollout, teacher, HEADER
from .learn import TRAIN, VALID
from .control import TRAVEL

COLUMNS = ("episode", *HEADER)


def read_episodes(path):
    """Reject data leakage, dropped frames and action/observation time shifts."""
    if set(TRAIN) & (set(VALID) | set(TASK)):
        raise ValueError("Training destinations overlap evaluation")
    rows = []
    with Path(path).open(encoding="utf-8-sig", newline="") as stream:
        records = csv.reader(stream)
        if tuple(next(records, [])) != COLUMNS:
            raise ValueError("Use the course demonstration CSV, including the episode column")
        for episode, goal in enumerate(TRAIN):
            last = HOME
            for step, (segment, xy) in enumerate(plan([goal])):
                raw = next(records, [])
                if len(raw) != len(COLUMNS):
                    raise ValueError(f"Missing or incomplete sample {episode}/{step}")
                row = tuple(map(float, raw))
                if not all(map(isfinite, row)):
                    raise ValueError("Non-finite number in demonstration")
                if row[:3] != (episode, step, segment) or not all(
                    isclose(a,b,rel_tol=0,abs_tol=1e-7) for a,b in zip(xy,row[3:5])):
                    raise ValueError(f"Wrong episode, order or goal at {episode}/{step}")
                if row[5:7] != last or row[7:9] != teacher(xy,last):
                    raise ValueError(f"Check the previous response and current command at {episode}/{step}")
                if any(int(v) != v or abs(v) > TRAVEL for v in row[9:11]):
                    raise ValueError(f"Position out of range at {episode}/{step}")
                last = row[9:11]
                rows.append(row)
        if next(records, None) is not None:
            raise ValueError("Unexpected extra data after training episodes")
    return rows


def capture(board, path):
    """Return to home between episodes. Never train on those return moves."""
    with path.open("w", encoding="utf8", newline="") as f:
        w = csv.writer(f)
        w.writerow(COLUMNS)
        for i, goal in enumerate(TRAIN):
            if i:
                for _ in range(20):
                    if board.exchange(HOME) == HOME:
                        break
                else:
                    raise RuntimeError("Check return to home")
            for row in rollout(plan([goal]), teacher, board):
                w.writerow((i,*row))
            f.flush()
            if (i+1)%9 == 0:
                print("episodes", i+1, "/", len(TRAIN), flush=True)


def main():
    from .board import Boards
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--serial", help="ST-LINK virtual COM port")
    mode.add_argument("--qemu", action="store_true", help="Use the LM3S MCU instead")
    parser.add_argument("--chain", action="store_true", help="Include TF-A and U-Boot")
    parser.add_argument("--elf", default="mcu/build-axis/zephyr/zephyr.elf")
    args = parser.parse_args()
    root = Path("arm/out")
    root.mkdir(exist_ok=True)
    name = "nucleo" if args.serial else "qemu"
    path = root/f"{name}-episodes.csv"
    partial = root/f"{name}-episodes.partial"
    with (root/f"{name}-episodes-uart.csv").open("w", encoding="utf8", newline="") as stream:
        board = Boards(stream, args.elf, False, None, args.serial, args.chain)
        try:
            board.boot()
            capture(board, partial)
        finally:
            board.close()
    rows = read_episodes(partial)
    partial.replace(path)
    print(path, "rows", len(rows), "late periods including return home", board.late)


if __name__ == "__main__":
    main()
