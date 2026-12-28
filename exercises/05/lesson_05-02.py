period = 1000
finish = relative = 0
for n, cost in enumerate([200, 1200, 300, 200]):
    release = n * period
    start = max(release, finish)
    finish = start + cost
    slack = release + period - finish
    print(n, start, relative, slack)
    relative += cost + period
