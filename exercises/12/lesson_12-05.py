for guard in (False, True):
    y = integral = prev = 0.0
    dt = 0.01
    for i in range(80):
        target = 2 if i < 40 else 0
        e = target - y
        trial = integral + e*dt
        raw = 1.5*e + 5*trial - 0.005*(y-prev)/dt
        u = max(-1, min(1, raw))
        if not guard or (raw-u)*e <= 0:
            integral = trial
        prev, y = y, y + 0.1*(u-y)
        if i in (39, 79):
            print(guard, i+1, round(integral, 3), round(y, 3))
