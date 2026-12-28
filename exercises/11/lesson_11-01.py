buf = bytearray()
for chunk in ([0, 170, 3, 10], [11, 12, 170, 1, 42], [170, 2, 7]):
    buf.extend(chunk)
    while len(buf) >= 2:
        length = buf[1]
        if buf[0] != 170 or not 1 <= length <= 8:
            del buf[0]
            continue
        if len(buf) < 2 + length:
            break
        print(list(buf[2:2+length]))
        del buf[:2+length]
print("pending", len(buf))
