def select_mode(gap_ms, deadline_ms):
    transition_ms, exit_ms = 3, 2
    shallow = 10 * gap_ms
    if gap_ms < transition_ms or deadline_ms < exit_ms:
        return 'shallow', shallow
    deep = 34 * transition_ms + 2 * (gap_ms - transition_ms)
    return ('deep', deep) if deep < shallow else ('shallow', shallow)

gaps = [(2, 5), (12, 5), (13, 2), (20, 1), (20, 5)]
total = 0
for duration, deadline in gaps:
    state, energy = select_mode(duration, deadline)
    total += energy
    print(duration, deadline, state, energy)
base = sum(ms * 10 for ms, deadline in gaps)
print('saved uJ', base - total)
assert select_mode(12, 2)[0] == 'shallow'
assert select_mode(13, 2)[0] == 'deep'
