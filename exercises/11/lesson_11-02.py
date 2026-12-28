import struct
registers = {16: 44, 17: 1, 18: 156, 19: 255}
tx = [0x80 | 16, 0, 0, 0, 0]
start = tx[0] & 0x7f
rx = [0] + [registers[start+i] for i in range(len(tx)-1)]
print("clocks", 8*len(tx))
print("axes", *struct.unpack("<hh", bytes(rx[1:])))
