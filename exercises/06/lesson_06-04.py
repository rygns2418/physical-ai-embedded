from itertools import combinations

mib = 1024 * 1024
items = [('Image', 0x40200000, 32*mib),
         ('DTB', 0x42000000, 64*1024),
         ('initrd', 0x42200000, 8*mib)]
for (a, x, n), (b, y, m) in combinations(items, 2):
    size = max(0, min(x+n, y+m) - max(x, y))
    print(a, b, size)
