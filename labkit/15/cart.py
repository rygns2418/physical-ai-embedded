import mujoco as mj
xml = """<mujoco>
  <option timestep="0.001" integrator="Euler" gravity="0 0 0"/>
  <worldbody>
    <body>
      <joint name="slide" type="slide" axis="1 0 0" damping="0"/>
      <geom type="box" size="0.04 0.04 0.04" mass="2"/>
    </body>
  </worldbody>
</mujoco>"""
m = mj.MjModel.from_xml_string(xml)
for dt in (0.01, 0.001):
    m.opt.timestep = dt
    d = mj.MjData(m)
    d.qfrc_applied[0] = 4.0
    for _ in range(round(0.5 / dt)):
        mj.mj_step(m, d)
    print(f"dt={dt:.3f} t={d.time:.3f} v={d.qvel[0]:.4f} x={d.qpos[0]:.4f}")
