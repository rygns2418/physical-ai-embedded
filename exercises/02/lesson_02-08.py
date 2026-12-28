def inspect(cfsr, bfar):
    bus = (cfsr >> 8) & 0xff
    address = hex(bfar) if bus & 0x80 else 'unknown'
    if bus & 0x18:
        clue = 'check-stack'
    elif bus & 0x04:
        clue = 'trace-earlier'
    elif bus & 0x02:
        clue = 'inspect-pc'
    else:
        clue = 'other'
    return clue, address

records = [(0x8200, 0x20005000), (0x0400, 0xdead),
           (0x1200, 0x4000), (0x01000000, 0)]
for status, addr in records:
    print(f'{status:08X}', *inspect(status, addr))
assert inspect(0x0200, 42)[1] == 'unknown'
assert inspect(0x8200, 0)[1] == '0x0'
