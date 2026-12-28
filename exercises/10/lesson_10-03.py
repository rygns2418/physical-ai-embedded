for inherit in [False, True]:
    priority = {"L": 3 if inherit else 1, "M": 2}
    duration = {"L": 90, "M": 400}
    order = sorted(priority, key=priority.get, reverse=True)
    elapsed = 0
    for task in order:
        elapsed += duration[task]
        if task == "L":
            break
    print(inherit, order[0], elapsed)
