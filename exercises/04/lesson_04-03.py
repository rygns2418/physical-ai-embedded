value = 0x96
bits = [(value >> i) & 1 for i in range(8)]
for stop in (1, 0):
    frame = [0] + bits + [stop]
    ok = frame[0] == 0 and frame[-1] == 1
    data = sum(bit << i for i, bit in enumerate(frame[1:9]))
    print(''.join(map(str, frame)), hex(data) if ok else 'framing')
print(f'{10 * 16 / 115200 * 1000:.3f} ms')
