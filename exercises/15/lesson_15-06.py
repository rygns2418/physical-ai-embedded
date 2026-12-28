from math import log, sqrt
train = [10., 8., 6.4, 5.12]
test = [5., 4.1, 3.1, 2.6]
pairs = list(zip(train, train[1:]))
den = sum(x*x for x,y in pairs)
assert den > 0
a = sum(x*y for x,y in pairs)/den
assert 0 < a < 1
p = test[0]
errors = []
for obs in test[1:]:
    p *= a
    errors.append(p-obs)
    print(f"prediction={p:.3f} observed={obs:.3f}")
print(f"b/J={-log(a)/.1:.3f}")
print(f"RMSE={sqrt(sum(e*e for e in errors)/len(errors)):.3f}")
