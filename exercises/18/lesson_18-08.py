from math import sqrt, isfinite
from itertools import groupby
grid = list(range(0,80,10))
def audit(rows):
    values = {}
    for t,e in rows:
        if t not in grid or t in values or not isfinite(e):
            return "INVALID"
        values[t] = e
    present = [t in values for t in grid]
    coverage = len(values)/len(grid)
    runs = [len(list(g)) for ok,g in groupby(present) if not ok]
    gap = max(runs,default=0)*10
    if not values:
        return "FAIL no data"
    rms = sqrt(sum(e*e for e in values.values())/len(values))
    passed = rms <= .04 and coverage >= .75 and gap <= 10
    return f"rms={rms:.3f} cover={coverage:.0%} gap={gap} pass={passed}"
for lost in ({20,50},{20,30}):
    rows = [(t,.03) for t in grid if t not in lost]
    print(audit(rows))
print(audit([]))
print(audit([(0,.02),(0,.03)]))
assert "pass=True" in audit([(t,.04) for t in grid])
assert "pass=False" in audit([(t,.03) for t in grid[:-2]])
