"""Compare the Zephyr timer with host UART timing. Run after probe.py with a reset."""
import argparse
import csv
from pathlib import Path
import os
import statistics
import time

from probe import connect, read_line


def check_link(rx, tx, output, samples):
    def request(line):
        t = time.monotonic_ns()
        msg = (line+"\n").encode("ascii")
        while msg:
            msg = msg[os.write(tx, msg):]
        fields = read_line(rx).split()
        return fields, (time.monotonic_ns()-t)/1e6

    if read_line(rx, 30) != "READY MCU":
        raise ValueError("Reset the MCU and close any serial monitor")
    time.sleep(.15)
    a, _ = request("T")
    if len(a) != 5 or a[0] != "T":
        raise ValueError("Use the Zephyr dual-axis image, not the chapter 4 bare-metal ELF")
    first = time.monotonic()
    rows, seq = [], 0
    due = first
    for k in range(samples):
        time.sleep(max(0, due-time.monotonic()))
        begin = time.monotonic()
        due = begin + .040
        for wire, goal in (("C", 120), ("D", -120)):
            seq += 1
            fields, rtt = request(f"{wire} {seq} {goal}")
            if (len(fields) != 6 or fields[:3] != ["S", str(seq), str(goal)]
                    or fields[5] != "OK" or abs(int(fields[3])) > 120):
                raise ValueError(f"Check sequence, device and round trip: {fields}")
            rows.append((k, wire, seq, goal, int(fields[3]), int(fields[4]), round(rtt, 4)))
    b, _ = request("T")
    elapsed = time.monotonic()-first
    if len(b) != 5 or b[0] != "T" or b[-1] != a[-1]:
        raise RuntimeError(f"Unexpected timing reply: {b}")
    count, short, long, hz = map(int, b[1:])
    if not 0 < hz or short > long or count <= int(a[1]):
        raise RuntimeError("Check system clock and timer")
    if tuple(r[4] for r in rows[-2:]) != (120, -120):
        raise RuntimeError("Check C/D routing and elapsed time")
    pair, _ = request("J")
    if (len(pair) != 4 or pair[0] != "J" or pair[2:] != ["120", "-120"]
            or not 0 <= int(pair[1]) < 2**32):
        raise RuntimeError("Check simultaneous position reporting and firmware version")
    print("same-tick positions", " ".join(pair))
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open("w", newline="", encoding="utf8") as f:
        w = csv.writer(f)
        w.writerow(["period", "axis", "seq", "target", "position", "mcu_ms", "rtt_ms"])
        w.writerows(rows)
    rtts = [r[-1] for r in rows]
    print("cumulative min/max tick gap (us)", round(short*1e6/hz, 2), round(long*1e6/hz, 2))
    print("timer callbacks", count-int(a[1]), "host elapsed (ms)", round(elapsed*1e3, 2))
    print("median/max UART RTT (ms)", round(statistics.median(rtts), 3), round(max(rtts), 3))
    print("dual axis", rows[-2][4], rows[-1][4], output)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    link = p.add_mutually_exclusive_group(required=True)
    link.add_argument("--serial")
    link.add_argument("--elf")
    p.add_argument("--output", type=Path, default=Path("arm/out/timing.csv"))
    p.add_argument("--samples", type=int, default=25, choices=range(4, 5001), metavar="4..5000")
    args = p.parse_args()
    with connect(args) as pair:
        check_link(*pair, args.output, args.samples)
