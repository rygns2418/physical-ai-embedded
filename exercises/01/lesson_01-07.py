scale = 1 << 15

def signed16(word):
    assert 0 <= word < 65536
    return word - 65536 if word & 0x8000 else word

def multiply(x, y):
    product = signed16(x) * signed16(y)
    magnitude = (abs(product) + scale // 2) // scale
    rounded = -magnitude if product < 0 else magnitude
    return rounded, min(scale - 1, max(-scale, rounded))

cases = [(0xc000, 0x4000), (0x8000, 0x8000),
         (0x0001, 0x4000), (0xffff, 0x4000)]
for x, y in cases:
    raw, result = multiply(x, y)
    print(f'{x:04X}', f'{y:04X}', raw, result)
assert multiply(0, 0x8000) == (0, 0)
assert multiply(0x8000, 0x8000)[1] == 32767
