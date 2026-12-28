higher = [(1, 4), (2, 5)]

def analyze(cost, deadline):
    r = cost
    trace = [r]
    while r <= deadline:
        interference = sum(((r + t - 1) // t) * c for c, t in higher)
        updated = cost + interference
        if updated == r:
            return True, trace
        assert updated > r
        trace.append(updated)
        r = updated
    return False, trace

for cost, deadline in [(3, 10), (3, 9), (2, 9)]:
    ok, trace = analyze(cost, deadline)
    print(cost, deadline, trace, ok)
assert analyze(3, 10)[0]
assert not analyze(3, 9)[0]
