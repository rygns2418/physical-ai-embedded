dt, decimation = 1/120, 2
x = [0., .92, -.83]
speed = [1., 6., -6.]
for k in range(3):
    for _ in range(decimation):
        x = [p+v*dt for p,v in zip(x,speed)]
    done = [i for i,p in enumerate(x) if abs(p) >= 1]
    print(k, [round(p,3) for p in x], "reset", done)
    for i in done:
        x[i] = 0.0
