flash = bytes.fromhex('2a 00')
for fill in (0x55, 0xaa):
    ram = bytearray([fill] * 8)
    ram[0:2] = flash
    ram[2:6] = bytes(4)
    assert len(ram) == 8
    print(ram.hex(), int.from_bytes(ram[0:2], 'little'))
