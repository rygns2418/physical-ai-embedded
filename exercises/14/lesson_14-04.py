from bisect import bisect_left
times, pos = [100,200,300], [.1,.3,.4]
assert len(times) == len(pos) and len(times) > 0
assert all(t1 < t2 for t1,t2 in zip(times,times[1:]))
def lookup(t):
    if not times[0] <= t <= times[-1]:
        return None
    j = bisect_left(times,t)
    if times[j] == t:
        return pos[j]
    w = (t-times[j-1])/(times[j]-times[j-1])
    return pos[j-1]*(1-w) + pos[j]*w
for t in [80,125,300,320]:
    x = lookup(t)
    print(t, "no history" if x is None else round(x+.40,3))
