u, v, cx, cy = 380, 210, 320, 240
fx, fy = 600, 600
for depth_mm in [600, 1200]:
    z = depth_mm / 1000
    assert 0 < z < 10
    x, y = (u-cx)*z/fx, (v-cy)*z/fy
    pixel = (round(fx*x/z+cx), round(fy*y/z+cy))
    print(f"XYZ={x:.3f},{y:.3f},{z:.3f} m", pixel)
    print(f"mm/px={1000*z/fx:.2f}")
    assert pixel == (u, v)
