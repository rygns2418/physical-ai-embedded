import struct
def decode(events):
    buf = bytearray()
    for chunk in events:
        if chunk is None:
            continue
        if chunk == b"":
            print("tail", len(buf))
            return
        buf.extend(chunk)
        while len(buf) >= 4:
            seq, temp = struct.unpack_from("<Hh", buf)
            print(seq, temp/10)
            del buf[:4]
raw = struct.pack("<HhHh", 7, 235, 8, -12)
decode([raw[:3], None, raw[3:], b""])
decode([raw[:4], raw[4:7], b""])
decode([b""])
