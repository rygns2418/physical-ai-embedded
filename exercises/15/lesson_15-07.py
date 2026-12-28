from math import isclose
base, center, mass = .010,.002,.5
torque, dt, steps = .16,.005,40
def inertia(radius):
    return base + center + mass*radius**2
def trial(r):
    omega = 0.
    for _ in range(steps):
        omega += torque*dt/inertia(r)
    return omega
for radius in (0.,.10,.20):
    speed = trial(radius)
    inferred = torque*dt*steps/speed
    print(f"r={radius:.2f} J={inferred:.4f} speed={speed:.4f}")
    assert isclose(inferred,inertia(radius))
offset = inertia(0)
assert isclose(inertia(.2)-offset,4*(inertia(.1)-offset))
assert isclose(trial(.20),1.)
