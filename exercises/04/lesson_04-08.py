def evaluate(ohm, cap_pf):
    rise_ns = 0.8473 * ohm * cap_pf / 1000
    low_ma = (3.3 - 0.4) * 1000 / ohm
    return rise_ns, low_ma

candidates = [820, 1000, 1500, 1800, 2200]
for cap in (200, 300, 400):
    valid = []
    for resistance in candidates:
        tr, current = evaluate(resistance, cap)
        if tr <= 300 and current <= 3:
            valid.append(resistance)
    lower = 2900 / 3
    upper = 300000 / (0.8473 * cap)
    print(cap, round(lower), round(upper), valid)
assert evaluate(820, 200)[1] > 3
assert evaluate(1800, 200)[0] > 300
