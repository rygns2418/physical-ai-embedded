from math import sqrt
dq, vmax, amax = 1.2, .9, 2.0
assert vmax > 0 and amax > 0
T = max(1.5*abs(dq)/vmax, sqrt(6*abs(dq)/amax))
for i in range(5):
    u = i/4
    q = dq*(3*u**2 - 2*u**3)
    v = dq*6*u*(1-u)/T if T else 0.
    accel = dq*(6-12*u)/T**2 if T else 0.
    print(f"t={T*u:.2f} q={q:.4f} v={v:.3f}")
    assert abs(accel) <= amax + 1e-10
    assert abs(v) <= vmax + 1e-10
