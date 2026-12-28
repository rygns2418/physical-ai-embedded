dt, target, gain = .1, 1., 4.
def read(q):
    return q
def update(measured):
    return max(-2., min(2., gain*(target-measured)))
def write(q, velocity):
    return q + dt*velocity
q = 0.
for tick in range(6):
    measured = read(q)
    cmd = update(measured)
    q = write(q,cmd)
    print(tick, f"start={measured:.3f} cmd={cmd:.3f} end={q:.3f}")
