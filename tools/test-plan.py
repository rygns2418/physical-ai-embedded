"""Check the handbook's hand-offs, arithmetic and references against the student files."""
import csv
import json
import math
import posixpath
import re
from pathlib import Path
from zipfile import ZipFile

root = Path(__file__).resolve().parents[1]
base = root / "platform"
data = json.loads((root / "work/curriculum.json").read_bytes())
book = data["BOOK"]
plan = (base / "COURSE.md").read_text("utf8")
assert re.findall(r"^\| (\d{2}) \|", plan, re.MULTILINE) == [f"{n:02}" for n in range(1,19)]
assert len(book) == 18 and sum(len(b["lessons"]) for b in book.values()) == 144
references = 0
for name in ("platform-lab.zip", "practice-kit.zip", "design-starter.zip"):
    with ZipFile(root/name) as z:
        files = set(z.namelist())
        assert len(files) == len(z.namelist()) and z.testzip() is None, name
        path = "student/platform/" if name.startswith("design") else "platform/"
        for need in ("COURSE.md", "MATERIALS.md", "virtual.md", "mcu/src/control.c",
                     "bare/f103.c", "bsp/boards/others/axis_f103/axis_f103.dts",
                     "linux/chain.sh", "linux/build.sh", "arm/board.py",
                     "arm/dataset.py","arm/inspect.py","design/integration.md"):
            assert path+need in files, (name,need)
        for file in files:
            assert not file.startswith("/") and ".." not in file.split("/") and "\\" not in file
            if not file.endswith(".md"):
                continue
            for link in re.findall(r"\]\(([^) ]+)\)", z.read(file).decode("utf8")):
                if link.startswith(("https://", "http://", "#")):
                    continue
                dest = posixpath.normpath(posixpath.join(posixpath.dirname(file),link.split("#")[0]))
                assert dest in files or any(x.startswith(dest+"/") for x in files), (name,file,link)
                references += 1

# Worst case for the accepted path with an AP limit of +/-800 mrad and no CR.
short = len(b"C 1 240\n") + len(b"S 1 240 0 0 OK\n")
seq, time = 2**31-1, 2**64-1
two_axis = sum(len(f"{axis} {n} -800\n") + len(f"S {n} -800 -800 {time} OK\n")
               for axis,n in zip("CD", (seq-1,seq)))
assert (short,two_axis)==(23,130)
for length in (short,two_axis):
    assert f"{length*10*1000/115200:.2f} ms" in plan
assert f"{40 - two_axis*10*1000/115200:.2f} ms" in plan
assert f"0x{0x20000000 + 20*1024:08X}" in plan
assert f"{81*(24+12):,}" in plan

# Recompute the geometry directly from each row, independently of arm.geometry.
traces = {}
for mode in ("control","edge"):
    csv_file = base / f"samples/arm-qemu-{mode}.csv"
    with csv_file.open(encoding="utf8",newline="") as f:
        traces[mode] = list(csv.DictReader(f))
    assert len(traces[mode]) == 108
    prev = (0,0)
    for i,row in enumerate(traces[mode]):
        assert int(row["step"])==i and int(row["segment"])==1+i//36
        pair = lambda key: tuple(int(row[key+s]) for s in "12")
        assert pair("last")==prev
        assert max(map(abs,pair("cmd")+pair("pos")))<=800
        prev = pair("pos")
        a,b = prev[0]/1000, 1.2+sum(prev)/1000
        pos = [180*f(a)+140*f(b) for f in (math.cos,math.sin)]
        ref = [float(row[f"ref_{xy}_mm"]) for xy in "xy"]
        assert math.dist(pos,[float(row["x_mm"]),float(row["y_mm"])])<1e-6
        assert abs(math.dist(pos,ref)-float(row["error_mm"])) < 1e-6
        if mode=="edge":
            assert all(row[key]==traces["control"][i][key] for key in ("ref_x_mm","ref_y_mm"))
            if i==47:
                lesson = (base/"design/integration.md").read_text("utf8")
                n=i+1
                x,y=map(lambda v:round(v*1000),ref)
                u,v=pair("last")
                c,d=pair("cmd")
                signal=f"G {n} {x} {y} {u} {v}\nA {n} {c} {d}\nC {2*n-1} {c}\nD {2*n} {d}"
                assert signal in lesson
print(f"18 hand-offs, {references} offline links, UART budget and 216 arm samples passed")
