def inspect(use_bl32, trace):
    expected = [1, 2, 31] + ([32] if use_bl32 else []) + [33]
    for pos, stage in enumerate(expected):
        if pos >= len(trace) or trace[pos] != stage:
            return f'check BL{stage}'
    if len(trace) > len(expected):
        return 'extra stage'
    return 'complete'

assert inspect(False, [1,2,31,33,33]) == 'extra stage'
for enabled, log in [(False,[1,2,31,33]), (True,[1,2,31,33]), (False,[1,2])]:
    print(inspect(enabled, log))
