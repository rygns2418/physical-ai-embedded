jobs = {'L': [0, 5, 4], 'S': [1, 3, 2], 'C': [2, 1, 2]}
trace = []
for now in range(9):
    ready = [k for k, (start, p, left) in jobs.items() if start <= now and left]
    if not ready:
        trace.append('-')
        continue
    key = min(ready, key=lambda k: jobs[k][1])
    jobs[key][2] -= 1
    trace.append(key)
print(''.join(trace))
