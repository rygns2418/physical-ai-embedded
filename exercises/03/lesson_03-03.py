vectors = [(0x20005000, 0x08000101),
           (0x20006000, 0x08000101),
           (0x20005000, 0x08000100)]
for sp, reset in vectors:
    pc = reset & ~1
    stack_ok = 0x20000000 < sp <= 0x20005000 and sp % 8 == 0
    code_ok = bool(reset & 1) and 0x08000000 <= pc < 0x08020000
    print(stack_ok, code_ok, hex(pc))
