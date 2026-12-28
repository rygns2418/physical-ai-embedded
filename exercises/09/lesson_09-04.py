bank = bytearray(32)
bank[28:32] = bytes([0x34, 0x12, 0, 0])
for offset in [28, 26, 30, 32]:
    if offset < 0 or offset + 4 > len(bank):
        print(offset, "range")
    elif offset % 4:
        print(offset, "alignment")
    else:
        print(offset, int.from_bytes(bank[offset:offset+4], "little"))
