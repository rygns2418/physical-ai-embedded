from math import isclose
def energy_ratio(h, n, semi):
    x, v, k, m = 1., 0., 4., 1.
    initial = .5*k*x*x
    values = [1.]
    for _ in range(n):
        w = v - h*k*x/m
        x += h*(w if semi else v)
        v = w
        values.append((m*v*v+k*x*x)/(2*initial))
    return values
for n in (50,100):
    h = 5/n
    for semi in (False,True):
        a = energy_ratio(h,n,semi)
        print(n,semi,f"low={min(a):.3f} high={max(a):.3f}")
        if not semi:
            assert isclose(a[-1],(1+4*h*h)**n)
assert max(energy_ratio(1.,5,True)) > 10
