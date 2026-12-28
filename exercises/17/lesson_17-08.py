from math import isfinite
def audit(ref,candidate,cut=.5):
    if len(ref) != len(candidate):
        raise ValueError("shape mismatch")
    bad, numeric, decision = [], [], []
    for i,(r,y) in enumerate(zip(ref,candidate)):
        if not (isfinite(r) and isfinite(y)):
            bad.append(i)
            continue
        if abs(y-r) > .0001+.001*abs(r):
            numeric.append(i)
        if (r >= cut) != (y >= cut):
            decision.append(i)
    return bad,numeric,decision

a = [0., .4999, .8, .2, .5]
b = [.00005, .5001, .81, float("nan"), .5]
report = audit(a,b)
print("invalid / numeric / changed",report)
assert report == ([3],[2],[1])
try:
    audit(a,b[:-1])
except ValueError as ex:
    print(ex)
