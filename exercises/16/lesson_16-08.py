def candidates(mid):
    low, high = -1., 1.
    mean = (low+mid+high)/3
    slope = (high-low)/2
    return [(0.,0.,mean), (0.,slope,mean),
            ((low+high)/2-mid,slope,mid)]
def mse(model, rows):
    a,b,c = model
    return sum((a*x*x+b*x+c-y)**2 for x,y in rows)/len(rows)

train = [(-1.,-1.), (0.,.3), (1.,1.)]
valid = [(x,x) for x in (-.5,.5)]
models = candidates(train[1][1])
for degree,m in enumerate(models):
    print(degree, f"train={mse(m,train):.5f} val={mse(m,valid):.5f}")
best = min(range(3), key=lambda i:mse(models[i],valid))
test = [(x,x) for x in (-.8,.2,.8)]
print("selected",best,f"test={mse(models[best],test):.5f}")
assert best == 1
assert mse(candidates(0.)[1],test) == 0.
