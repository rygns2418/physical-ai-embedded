child = 0x1000
parent = (0x0 << 32) | 0x40000000
size = 0x1000
for addr, length in [(0x1200, 0x80), (0x1ff0, 16), (0x1ff0, 17)]:
    offset = addr - child
    if offset < 0 or length <= 0 or offset + length > size:
        print("outside")
    else:
        first = parent + offset
        print(hex(first), hex(first + length - 1))
