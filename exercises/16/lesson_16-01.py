for policy in ("fixed", "adjust"):
    x, total = 0., 0.
    for t in range(1, 5):
        diff = 1-x
        step = .4 if policy=="fixed" else min(.4, abs(diff))
        x += step if diff>0 else -step
        total -= abs(1-x)
        reached = abs(1-x) <= .05
        if reached:
            break
    print(policy, t, round(total,2), "success" if reached else "timeout")
