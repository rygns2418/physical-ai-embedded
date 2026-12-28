goal, b, kp = 10, 0.1, 0.4
for feed, load in [(0, 0), (1, 0), (1, 0.5)]:
    y = 0.0
    for k in range(200):
        u = kp * (goal-y) + feed
        y += 0.01 * (u - b*y - load) / 0.02
    print(round(y, 2), round(goal-y, 2))
