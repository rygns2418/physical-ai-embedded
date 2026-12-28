for delay in (0, 1, 3):
    x = [0.0]
    for i in range(60):
        measured = x[max(0, i-delay)]
        x.append(x[-1] + 0.25*(1-measured))
    stable = next((k for k in range(len(x))
                   if all(abs(1-y) <= 0.02 for y in x[k:])), None)
    total = sum(abs(1-y) for y in x[:-1])
    print(delay, round(max(x), 3), stable, round(total, 3))
