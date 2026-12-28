for cls, machine in [(1, 40), (2, 183)]:
    ident = bytes.fromhex('7f454c46') + bytes([cls, 1, 1]) + bytes(9)
    head = ident + bytes([2, 0]) + machine.to_bytes(2, 'little')
    assert head[:4].hex() == '7f454c46' and head[5] == 1
    arch = int.from_bytes(head[18:20], 'little')
    print({1: 32, 2: 64}[head[4]], {40: 'Arm', 183: 'AArch64'}[arch])
