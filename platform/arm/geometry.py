"""Two revolute joints in the plane. One positive-elbow solution within the stops."""
from math import atan2, acos, cos, sin, isfinite
from .control import TRAVEL

L1, L2 = 180., 140.       # mm
BIAS = 1.2                # relative elbow angle at encoder zero, radians
HOME = (0, 0)
TASK = ((260., 60.), (210., 180.), (190., 70.))


def chain(q):
    a, b = q[0] / 1000, BIAS + q[1] / 1000
    elbow = (L1*cos(a), L1*sin(a))
    tip = (elbow[0] + L2*cos(a+b), elbow[1] + L2*sin(a+b))
    return elbow, tip


def inverse(xy):
    x, y = xy
    d = (x*x + y*y - L1*L1 - L2*L2) / (2*L1*L2)
    if not isfinite(d) or abs(d) > 1 + 1e-12:
        raise ValueError("point outside geometric reach")
    b = acos(max(-1., min(1., d)))
    a = atan2(y, x) - atan2(L2*sin(b), L1 + L2*cos(b))
    raw = 1000*a, 1000*(b-BIAS)
    if any(abs(v) > TRAVEL + 1e-7 for v in raw):
        raise ValueError("point outside joint travel")
    return tuple(round(v) for v in raw)


def line(start, finish, samples):
    """Cartesian segment with zero end speeds, excluding start."""
    if samples <= 0:
        raise ValueError("positive step count required")
    for k in range(1, samples+1):
        u = k / samples
        w = u*u*(3-2*u)
        yield tuple(s + (e-s)*w for s, e in zip(start, finish))


def plan(points=TASK, steps=24, rest=12):
    """Reject unachievable reference samples before starting the device."""
    if not points or rest < 1:
        raise ValueError("at least one point and one dwell sample required")
    prev = chain(HOME)[1]
    schedule = []
    for n, xy in enumerate(points, 1):
        for goal in list(line(prev, xy, steps)) + [xy] * rest:
            inverse(goal)
            schedule.append((n, goal))
        prev = xy
    return schedule


if __name__ == "__main__":
    for xy in TASK:
        q = inverse(xy)
        print("mm", xy, "mrad", q, "mm", tuple(round(v, 2) for v in chain(q)[1]))
    print("planned samples", len(plan()))
