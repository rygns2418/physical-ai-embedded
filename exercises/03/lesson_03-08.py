def record(generation, value):
    return bytes([value, generation, (value + generation) % 256, 0xA5])

def restore(slots):
    choices = []
    for slot in slots:
        if len(slot) != 4:
            continue
        value, gen, check, marker = slot
        if marker == 0xA5 and check == (value + gen) % 256:
            choices.append((gen, value))
    return max(choices, default=None)

old, new = record(7, 20), record(8, 25)
for written in range(5):
    slot = new[:written] + bytes([255]) * (4 - written)
    chosen = restore([old, slot])
    print(written, chosen)
    assert chosen == ((8, 25) if written == 4 else (7, 20))
damaged = bytes([26]) + new[1:]
assert restore([damaged, old]) == (7, 20)
assert restore([b'', damaged]) is None
