addr = 0x68
payload = [0x12, 0x34]
assert 0 <= addr < 128
print('S', hex(addr << 1), 'ACK 0x20 ACK Sr', hex((addr << 1) | 1), 'ACK')
for i, value in enumerate(payload):
    print(hex(value), 'NACK P' if i == len(payload)-1 else 'ACK')
print((3 + len(payload)) * 9 / 400_000 * 1e6, 'us')
