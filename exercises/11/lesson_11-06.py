import struct
from binascii import crc_hqx
last, now = 254, 100
for seq, sent, damage in [(255,95,0), (0,96,1), (0,97,0),
                           (0,97,0), (1,80,0), (2,99,0),
                           (130,99,0), (3,99,None)]:
    body = struct.pack(">BHh", seq, sent, -123)
    wire = bytearray(body + crc_hqx(body, 0xffff).to_bytes(2, "big"))
    if damage is None:
        wire.pop()
    else:
        wire[4] ^= damage
    if len(wire) != 7:
        print("bad-length")
        continue
    data = wire[:-2]
    if crc_hqx(data, 0xffff) != int.from_bytes(wire[-2:], "big"):
        print("corrupt")
        continue
    n, t, value = struct.unpack(">BHh", data)
    step = (n - last) % 256
    if not 0 <= now-t <= 10:
        print("stale")
    elif step == 128:
        print("ambiguous")
    elif not 1 <= step < 128:
        print("duplicate-or-old")
    else:
        print("ok", n, "skipped", step-1)
        last = n
