import struct
loader = "/lib/ld-linux-aarch64.so.1"
for machine, files in [(62, set()), (183, set()), (183, {loader})]:
    header = bytearray(20)
    header[:6] = bytes([127, 69, 76, 70, 2, 1])
    struct.pack_into("<H", header, 18, machine)
    arch, = struct.unpack_from("<H", header, 18)
    if arch != 183:
        result = "wrong-arch"
    elif loader not in files:
        result = "no-loader"
    else:
        result = "header-and-loader-ok"
    print(arch, result)
