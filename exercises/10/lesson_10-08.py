def analyze(rows):
    if not rows or rows[0][1] != "W" or rows[-1][1] != "F":
        return "incomplete"
    if any(x[0] > y[0] for x,y in zip(rows, rows[1:])):
        return "bad-time"
    if any(e == "F" for t,e in rows[:-1]):
        return "bad-order"
    start, first, running = None, None, 0
    for t, event in rows[1:]:
        if event == "I" and start is None:
            start = t
            if first is None:
                first = t
        elif event in ("O", "F") and start is not None:
            running += t-start
            start = None
        else:
            return "bad-order"
    total = rows[-1][0] - rows[0][0]
    wait = first - rows[0][0]
    return wait, running, total-wait-running
a = [(100,"W"),(140,"I"),(180,"O"),(230,"I"),(260,"F")]
print(analyze(a))
print(analyze(a[:-1]))
print(analyze(a[:2]+a[3:]))
print(analyze([(0,"W"),(40,"I"),(39,"F")]))
print(analyze([(0,"W"),(0,"I"),(25,"F")]))
