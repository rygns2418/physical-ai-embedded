def decode(buf, start):
    if start < 0 or start + 5 > len(buf):
        return 'short'
    if buf[start] != 0xA5:
        return 'type'
    value = 0
    for i in range(4):
        value |= buf[start + 1 + i] << (8 * i)
    return value

packet = bytes.fromhex('a5 78 56 34 12')
for pad in range(4):
    data = bytes(pad) + packet
    aligned = (pad + 1) % 4 == 0
    result = decode(data, pad)
    assert result == 0x12345678
    print(pad, aligned, hex(result))
print(decode(packet[:-1], 0), decode(packet, -1))
assert decode(bytes(5), 0) == 'type'
