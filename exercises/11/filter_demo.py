import socket as so
import struct

fmt = "=IB3x8s"
assert struct.calcsize(fmt) == 16
mask = so.CAN_EFF_FLAG | so.CAN_RTR_FLAG | so.CAN_SFF_MASK
args = so.AF_CAN, so.SOCK_RAW, so.CAN_RAW
with so.socket(*args) as rx, so.socket(*args) as tx:
    rx.setsockopt(so.SOL_CAN_RAW, so.CAN_RAW_FILTER,
                  struct.pack("=II", 0x120, mask))
    rx.bind(("bookcan0",))
    tx.bind(("bookcan0",))
    rx.settimeout(0.5)
    for number, ident in enumerate([0x121, 0x120, 0x121, 0x120]):
        frame = struct.pack(fmt, ident, 1, bytes([number]))
        tx.send(frame)
    received = []
    while True:
        try:
            frame = rx.recv(16)
        except so.timeout:
            break
        ident, size, data = struct.unpack(fmt, frame)
        received.append((hex(ident), data[:size].hex()))
    print(received)
    assert received == [("0x120", "01"), ("0x120", "03")]
