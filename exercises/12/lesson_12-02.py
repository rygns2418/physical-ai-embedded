alpha = 0.5
filtered = 0.0
for delta in [0, 1, 0, 1, 2, 2]:
    speed = delta * 0.018 / 0.001
    filtered += alpha * (speed-filtered)
    print(round(speed), round(filtered, 4))
