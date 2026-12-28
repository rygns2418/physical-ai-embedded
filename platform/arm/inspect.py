"""Check one continuous rollout before comparing two control policies."""
import argparse
import csv
from math import dist, isclose, isfinite
from pathlib import Path
from .geometry import HOME, chain
from .motion import HEADER, summary
from .control import TRAVEL


def load(path):
    with Path(path).open(encoding="utf-8-sig", newline="") as f:
        reader = csv.reader(f)
        if tuple(next(reader, [])) != HEADER:
            raise ValueError("Expected a trajectory CSV from arm.demo")
        rows = []
        previous = HOME
        for i, cells in enumerate(reader):
            row = tuple(map(float, cells))
            if (len(row)!=len(HEADER) or not all(map(isfinite,row)) or row[0]!=i
                    or row[4:6]!=previous or any(int(x)!=x or abs(x)>TRAVEL for x in row[4:10])):
                raise ValueError(f"Check row {i+1}, sample order, units and previous reply")
            tip = chain(row[8:10])[1]
            if dist(tip,row[10:12]) > 1e-6 or abs(dist(row[2:4],tip)-row[-1]) > 1e-6:
                raise ValueError(f"Check the arm geometry in row {i+1}")
            previous = row[8:10]
            rows.append(row)
    if not rows:
        raise ValueError("Empty recording")
    return rows


def trace(rows, i):
    if not 0 <= i < len(rows):
        raise ValueError("Select a sample within the recording, starting from one")
    row = rows[i]
    print("sample",i+1,"ref_mm",row[2:4],"last_mrad",row[4:6])
    print("wire",f"C {2*i+1} {int(row[6])}", "/", f"D {2*i+2} {int(row[7])}")
    print("reply_mrad", row[8:10], "tip_mm", tuple(round(x,3) for x in row[10:12]))
    if i+1 < len(rows):
        print("next_input_mrad", rows[i+1][4:6])
    print("end_errors_mm, peak_tracking_mm", summary(rows))


def compare(a,b):
    if len(a)!=len(b) or any(not all(isclose(p,q,abs_tol=1e-7,rel_tol=0)
        for p,q in zip(x[:4],y[:4])) for x,y in zip(a,b)):
        raise ValueError("For comparison keep the same reference points and sample grid")
    diffs = [dist(x[10:12],y[10:12]) for x,y in zip(a,b)]
    print("mean and peak distance between runs (mm)",round(sum(diffs)/len(diffs),3),round(max(diffs),3))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path", type=Path)
    parser.add_argument("--compare", type=Path)
    parser.add_argument("--sample", type=int, default=1)
    args = parser.parse_args()
    a = load(args.path)
    trace(a,args.sample-1)
    if args.compare:
        b = load(args.compare)
        trace(b,args.sample-1)
        compare(a,b)
