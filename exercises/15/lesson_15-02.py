import xml.etree.ElementTree as ET
xml = """<mujoco>
<option timestep="0.01"/>
<worldbody><body><joint name="x" type="slide" axis="1 0 0"/>
<geom type="sphere" size=".05" mass="2"/></body></worldbody>
<actuator><motor joint="x"/></actuator></mujoco>"""
m = ET.fromstring(xml)
h = float(m.find("option").get("timestep"))
mass = float(m.find(".//geom").get("mass"))
states = [[x,0.] for x in (0.,.25)]
for i in range(10):
    for s in states:
        s[1] += h*4/mass
        s[0] += h*s[1]
for x,v in states:
    print(f"x={x:.4f} v={v:.3f}")
assert abs(states[1][0]-states[0][0]-.25) < 1e-9
