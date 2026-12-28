old = 0b10110101
shift, width = 2, 2
mask = ((1 << width) - 1) << shift
for mode in range(4):
    value = (old & ~mask) | ((mode << shift) & mask)
    assert (old ^ value) & ~mask == 0
    print(mode, f'{value:08b}', (value & mask) >> shift)
