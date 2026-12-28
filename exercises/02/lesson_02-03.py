active, pending = [], []
for priority in [5, 2, 4, 1]:
    if not active or priority < active[-1]:
        active.append(priority)
    else:
        pending.append(priority)
    print(priority, len(active) * 32, pending)
