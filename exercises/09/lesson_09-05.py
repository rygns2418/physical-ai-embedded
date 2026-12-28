capacity = 3
used = lost = 0
for arrivals in [0, 4, 2, 0, 0]:
    accepted = min(capacity - used, arrivals)
    lost += arrivals - accepted
    used += accepted
    used = max(0, used - 1)
    print(arrivals, used, lost)
