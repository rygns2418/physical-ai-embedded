trace = [('monitor', 0xC), ('loader', 0x8), ('kernel', 0x4), ('irq', 0x4)]
prev = None
for stage, raw in trace:
    level = (raw >> 2) & 3
    print(stage, f'EL{level}', 'same' if level == prev else 'enter')
    prev = level
