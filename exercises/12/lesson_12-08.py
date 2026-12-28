def fit(rows):
    if len(rows) < 2:
        return None
    w0 = sum(w for w,u in rows)/len(rows)
    u0 = sum(u for w,u in rows)/len(rows)
    spread = sum((w-w0)**2 for w,u in rows)
    if spread < 1e-12:
        return None
    slope = sum((w-w0)*(u-u0) for w,u in rows)/spread
    return u0 - slope*w0, slope
train = [(2,1.5), (4,2.5), (6,3.5)]
a,b = fit(train)
print(a,b)
for w,actual in [(3,2.0), (5,3.4)]:
    predicted = a + b*w
    print(w, predicted, round(actual-predicted, 3))
print(fit([(4,2.4), (4,2.6)]))
assert fit([]) is None
