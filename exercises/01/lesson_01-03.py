base = 0x20000000
ram = bytes.fromhex('34 12 00 00 01 02 03 04')
for addr in (base, base+2, base+4, base+8):
    off = addr - base
    if off < 0 or off + 4 > len(ram):
        print('range')
    elif addr % 4:
        print('alignment')
    else:
        print(hex(int.from_bytes(ram[off:off+4], 'little')))
