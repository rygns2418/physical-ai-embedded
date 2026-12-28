"""Summarize the run.py default (non-ROS) 65-command acceptance test."""
import csv
import sys


def inspect(path):
    log = []
    with open(path, newline="", encoding="utf-8") as f:
        for row in csv.reader(f):
            if not row or row[0] == "host_ms":
                continue
            t, src, line = row
            if (src == "host" or (src == "AP" and line.startswith(("READY AP ", "C ", "R ")))
                    or (src == "MCU" and line.startswith(("S ", "E ")))):
                log.append((float(t), src, line))
    queue = iter(log)

    def take(src, prefix):
        rec = next(queue, None)
        if rec is None or rec[1] != src or not rec[2].startswith(prefix):
            raise ValueError(f"expected {src} {prefix}, got {rec}")
        return rec

    def match(src, line):
        t, _, content = take(src, line)
        if content != line:
            raise ValueError(f"expected {line}, got {content}")
        return t

    limit = int(take("AP", "READY AP ")[2].split()[-1])
    errors, rtts = [], []
    for i in range(66):
        seq = max(1, i)
        sent, _, line = take("host", f"P {seq} ")
        target = int(line.split()[-1])
        command = max(-limit, min(target, limit))
        match("AP", f"C {seq} {command}")
        if i == 1:
            match("MCU", "E 1 STALE")
            match("AP", "R E 1 STALE")
            _, _, hold = take("MCU", "S 1 ")
            fields = hold.split()
            if fields[2] != fields[3] or fields[5] != "HOLD" or int(fields[4])-first_tick != 150:
                raise ValueError(hold)
            match("AP", "R "+hold)
            continue
        _, _, msg = take("MCU", f"S {seq} {command} ")
        fields = msg.split()
        pos = int(fields[3])
        if fields[5] != "OK" or abs(pos) > 1000:
            raise ValueError(msg)
        received = match("AP", "R "+msg)
        if i == 0:
            first_tick = int(fields[4])
            if target != 1200:
                raise ValueError("initial target")
        else:
            if received < sent:
                raise ValueError("host clock order")
            rtts.append(received - sent)
            if (seq-1) % 16 == 0:
                goal = (0, 600, -600, 0)[(seq-1)//16-1]
                expected = max(-limit, min(limit, goal))
                errors.append(abs(expected - pos))
    if next(queue, None) or max(errors) > 8:
        raise ValueError(f"unexpected tail or excessive endpoint error {errors}")
    print(f"{path} limit={limit} mrad error={errors} mrad n={len(rtts)} "
          f"max={max(rtts):.3f} ms missed40={sum(x > 40 for x in rtts)}")
    return limit


if __name__ == "__main__":
    for filename in sys.argv[1:] or ["trace.csv"]:
        inspect(filename)
