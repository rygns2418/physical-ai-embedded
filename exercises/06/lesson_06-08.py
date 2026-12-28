def run(events, budget=2):
    confirmed = 'A'
    candidate = 'B'
    left = budget
    log = []
    for event in events:
        trial = candidate is not None and left > 0
        slot = candidate if trial else confirmed
        if trial:
            left -= 1
        if trial and event == 'ready':
            confirmed = slot
            candidate = None
        log.append(f'{slot}/{left}/{confirmed}')
    return ' '.join(log)

print(run(['kernel', 'ready', 'ready']))
print(run(['kernel', 'reset', 'ready']))
print(run(['ready', 'ready'], budget=0))
assert run(['ready', 'reset'], 1) == 'B/0/B B/0/B'
assert run(['reset', 'ready'], 1) == 'B/0/A A/0/A'
