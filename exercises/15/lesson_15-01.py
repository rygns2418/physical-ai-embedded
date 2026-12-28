def run(n, semi):
    h = 1/n
    x = v = 0.
    for _ in range(n):
        next_v = v + 2*h
        x += h*(next_v if semi else v)
        v = next_v
    return x
for n in (10,20,40):
    lo, hi = run(n,False), run(n,True)
    print(n, f"{lo:.3f} {hi:.3f} error={abs(lo-1):.3f}")
    assert abs((lo+hi)/2-1) < 1e-10
