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
        for num in range(1,19):
            file=f"study/{num:02}.md"
            assert z.read(path+file).decode().splitlines()==(base/file).read_text("utf8").splitlines()
        for sample in ('timing-qemu.csv','open-loop-qemu.csv','arm-qemu-states.csv'):
            assert path+"samples/"+sample in files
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
with_snapshot = two_axis + len(f"J\nJ {2**32-1} -800 -800\n")
assert with_snapshot == 155
for duration in (with_snapshot*10*1000/115200, 40-with_snapshot*10*1000/115200):
    assert f"{duration:.2f} ms" in plan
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
# A source excerpt in a study should always match its implementation.
count = 0
for chapter in sorted((base/"study").glob("??.md")):
    source = chapter.read_text("utf8")
    for file,lang,code in re.findall(r"^`([^`\n]+)`\n\n```(\w+)\n(.*?)\n```",source,re.S|re.M):
        assert code in (base/file).read_text("utf8"), (chapter.name,file)
    for code in re.findall(r"^```bash\n(.*?)\n```",source,re.S|re.M):
        for embedded in re.findall(r"<<'PY'\n(.*?)\nPY\b",code,re.S):
            compile(embedded,chapter.name,"exec")
        count += 1
assert count==19
with (base/"samples/arm-qemu-states.csv").open(encoding="utf8") as f:
    states = [tuple(map(int,row)) for row in list(csv.reader(f))[1:]]
assert len(states)==108 and states[47]==(48,2289,-111,18)
assert all(v[0]==i+1 and max(map(abs,v[2:]))<=800 for i,v in enumerate(states))
assert all(b[1]>a[1] for a,b in zip(states,states[1:]))
with (base/"samples/open-loop-qemu.csv").open(encoding="utf8") as f:
    dialogue = list(csv.DictReader(f))
assert len(dialogue)==64
for i in range(16):
    h,p,m,r = dialogue[4*i:4*i+4]
    assert [t["from"] for t in (h,p,m,r)]==["host","AP","MCU","AP"]
    assert h["line"]==f"P {i+1} "+("900" if i<8 else "-120")
    assert p["line"]==f"C {i+1} "+("800" if i<8 else "-120")
    assert r["line"]=="R "+m["line"]
print(f"18 hand-offs, {references} offline links, UART budget and 216 arm samples passed")
