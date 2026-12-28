from math import isclose
data = [(-2,-1.2),(-1,-.6),(1,.6),(2,1.2)]
def loss(w):
    return sum((w*x-u)**2 for x,u in data)/len(data)
def grad(w):
    return 2*sum(x*(w*x-u) for x,u in data)/len(data)
h = 1e-5
for w in (0.,.6,1.):
    numeric = (loss(w+h)-loss(w-h))/(2*h)
    assert isclose(grad(w),numeric,abs_tol=1e-8)
print("gradient check passed")
for eta in (.1,.4,.5):
    w = 0.
    history = []
    for _ in range(6):
        w -= eta*grad(w)
        history.append(round(w,4)+0.)
    print(eta, history, f"loss={loss(w):.5f}")
assert loss(w) > loss(0.)
