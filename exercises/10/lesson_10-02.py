period = 1000
relative = absolute = 0
for k, work in enumerate([80, 80, 80, 80], 1):
    target = period * k
    relative += work + period + 20
    absolute = max(absolute + work, target) + 20
    print(k, relative - target, absolute - target)
