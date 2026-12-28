data = [(-2,-1), (-1,-.5), (1,.5), (2,1)]
den = sum(e*e for e,u in data)
assert den > 0
w = sum(e*u for e,u in data)/den
print("gain", w)
for bias in [0., .1]:
    e = 3.
    trace = []
    for _ in range(5):
        action = w*e + bias
        e -= action
        trace.append(round(e,5)+0.)
    print(bias, trace)
