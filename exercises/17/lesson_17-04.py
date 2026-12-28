from math import isclose
w, b, a, mu, beta = 2., 1., .5, 3., .25
wf, bf = a*w, a*(b-mu)+beta
print("fused", wf, bf)
for x in [-2., 0., 4.]:
    before = a*((w*x+b)-mu)+beta
    after = wf*x+bf
    print(x, before, after)
    assert isclose(before,after,rel_tol=1e-6,abs_tol=1e-7)
