start, limit = 250, 10
for ready_at in (3, 4, 6):
    for now in (253, 0, 3, 4, 6):
        elapsed = (now - start) % 256
        if now == ready_at and elapsed <= limit:
            result = 'ready'
        elif elapsed >= limit:
            result = 'timeout'
        else:
            continue
        print(ready_at, now, elapsed, result)
        break
