for inherit in (False, True):
    remaining = {'L': 3, 'M': 5}
    priority = {'L': 1 if inherit else 5, 'M': 3}
    trace = []
    while remaining['L']:
        ready = [k for k in remaining if remaining[k]]
        who = min(ready, key=priority.get)
        remaining[who] -= 1
        trace.append(who)
    print(inherit, ''.join(trace), len(trace))
