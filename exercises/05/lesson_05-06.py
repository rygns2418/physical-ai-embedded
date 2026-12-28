events = [(0,'good'), (49,'bad'), (50,'none'), (51,'none'),
          (100,'none'), (101,'good')]
for limit in (50, 100):
    last = None
    states = []
    for now, event in events:
        if event == 'good':
            last = now
        expired = last is None or now - last >= limit
        states.append('X' if expired else '.')
    print(limit, ''.join(states))
