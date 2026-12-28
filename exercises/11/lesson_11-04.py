frames = [0x11f, 0x120, 0x121, 0x12f, 0x130]
reference = 0x120
for mask in [0x7f0, 0x7ff]:
    match = [hex(f) for f in frames
             if (f & mask) == (reference & mask)]
    print(hex(mask), *match)
