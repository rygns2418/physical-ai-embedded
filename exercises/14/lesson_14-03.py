import xml.etree.ElementTree as ET
xml = """<robot name="arm">
<link name="base"/><link name="arm"/><link name="tip"/>
<joint name="j1" type="fixed"><parent link="base"/>
<child link="arm"/><origin xyz=".30 0 0"/></joint>
<joint name="j2" type="fixed"><parent link="arm"/>
<child link="tip"/><origin xyz=".20 0 0"/></joint>
</robot>"""
r = ET.fromstring(xml)
links = {e.get("name") for e in r.findall("link")}
assert len(links) == len(r.findall("link")) and None not in links
parent = {}
for j in r.findall("joint"):
    assert j.get("type") == "fixed"
    p = j.find("parent").get("link")
    c = j.find("child").get("link")
    assert p in links and c in links and c not in parent
    origin = j.find("origin")
    dx,dy,dz = map(float,origin.get("xyz").split())
    assert dy == dz == 0 and not any(map(float,origin.get("rpy","0 0 0").split()))
    parent[c] = (p,dx)
root, = links - parent.keys()
x = {root: 0.0}
for _ in links:
    for c, (p, dx) in parent.items():
        if p in x:
            x[c] = x[p] + dx
assert x.keys() == links
print(root, x["arm"], x["tip"])
