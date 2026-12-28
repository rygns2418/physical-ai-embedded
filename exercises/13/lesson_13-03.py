from math import radians, cos, sin, hypot
l1, l2 = .30, .20
for a, b in [(0, 0), (30, 60), (0, 180)]:
    q1, q2 = radians(a), radians(b)
    x = l1*cos(q1) + l2*cos(q1+q2)
    y = l1*sin(q1) + l2*sin(q1+q2)
    r = hypot(x, y)
    assert abs(l1-l2)-1e-9 <= r <= l1+l2+1e-9
    print(a, b, f"x={x:.3f} y={y:.3f} r={r:.3f}")
