offset = 4096 * 64
first = b'BL1'.ljust(32 * 1024, bytes(1))
bundle = b'FIP'.ljust(128 * 1024, bytes(1))
assert len(first) <= offset
for image in [first + bundle, first.ljust(offset, bytes(1)) + bundle]:
    print(len(image), hex(image.find(b'FIP')), image[offset:offset+3] == b'FIP')
