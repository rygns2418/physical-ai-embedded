cases = [(0,1,1), (1,0,1), (1,1,0), (1,1,1)]
checks = ['zephyr.dts', '.config', 'device init']
for flags in cases:
    cause = next((label for label, ok in zip(checks, flags) if not ok), 'ready')
    print(cause)
