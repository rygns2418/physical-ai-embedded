def replay(events, limit):
    count = seq = merged = empty = 0
    seen = []
    for event in events:
        if event == 'A':
            seq += 1
            if count == limit:
                merged += 1
            else:
                count += 1
        elif count:
            count -= 1
            seen.append(seq)
        else:
            empty += 1
    assert seq == merged + count + len(seen)
    return seen, merged, empty

for limit in (1, 2, 4):
    print(limit, replay('AAAWAWWWW', limit))
assert replay('AWAW', 1) == ([1, 2], 0, 0)
assert replay('WW', 1) == ([], 0, 2)
