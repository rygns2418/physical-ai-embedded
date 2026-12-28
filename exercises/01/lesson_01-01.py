samples = [(1000, 1350, 270), (2000, 2500, 286), (3000, 3620, 298)]
limit = 500
for t_sample, t_apply, count in samples:
    age = t_apply - t_sample
    angle = count * 360 / 3600
    error = 30 - angle
    status = 'ok' if 0 <= age <= limit else 'stale'
    print(age, f'{error:+.1f}', status)
