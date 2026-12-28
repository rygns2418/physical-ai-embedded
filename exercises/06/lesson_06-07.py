def place(header, base, limit):
    if len(header) < 64:
        return 'short'
    if header[56:60] != bytes.fromhex('41 52 4D 64'):
        return 'format'
    offset = int.from_bytes(header[8:16], 'little')
    size = int.from_bytes(header[16:24], 'little')
    if size == 0:
        return 'review'
    if base % (2 * 1024**2):
        return 'align'
    start = base + offset
    if start > limit or size > limit - start:
        return 'overflow'
    return f'[{start:#x}, {start+size:#x})'

h = bytearray(64)
h[8:16] = (0x80000).to_bytes(8, 'little')
h[16:24] = (8 * 1024**2).to_bytes(8, 'little')
h[56:60] = bytes.fromhex('41 52 4D 64')
base, limit = 0x40000000, 0x40880000
for shift, cut in [(0, 0), (0, 1), (4, 0)]:
    print(place(h, base + shift, limit - cut))
print(place(h[:63], base, limit), place(bytes(64), base, limit))
h[16:24] = bytes(8)
print(place(h, base, limit))
