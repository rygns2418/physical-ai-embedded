import struct
buf = struct.pack(">4I", 0xd00dfeed, 128, 56, 96) + bytes(112)
for raw in (buf, buf[:110], buf[:12]):
    if len(raw) < 16:
        print("short-prefix", len(raw))
        continue
    magic, size, tree, strings = struct.unpack_from(">4I", raw)
    prefix_ok = (magic == 0xd00dfeed and size <= len(raw)
                 and 40 <= tree < size and 40 <= strings < size)
    print(hex(magic), size, len(raw), prefix_ok)
