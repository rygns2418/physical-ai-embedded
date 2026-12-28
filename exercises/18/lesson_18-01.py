from struct import Struct
wire = Struct(">HIH")
row = (12, 600, 365)
frame = wire.pack(*row)
print(wire.size, frame.hex())
assert wire.unpack(frame) == row
for fmt in (">HIH","<HIH"):
    seq, t, u = Struct(fmt).unpack(frame)
    print(seq,t,u,"valid pixel",0 <= u < 640)
