bitrate = 500000
ids = [0x210, 0x081, 0x120]
print("first", hex(min(ids)))
for joints in [1, 2, 3]:
    bits = 47 + 8*8
    demand = joints * 2 * 1000 * bits
    print(joints, round(100*demand/bitrate, 1))
