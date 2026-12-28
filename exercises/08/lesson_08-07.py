def divider(parent, target, ppm):
    valid = []
    for d in range(1, 9):
        error = abs(parent-target*d)
        if error*1_000_000 <= ppm*target*d:
            valid.append(d)
    return valid
for parent in [96_000_000, 96_096_000, 96_096_001, 100_000_000]:
    a = divider(parent, 24_000_000, 1000)
    b = divider(parent, 12_000_000, 1000)
    print(parent, [(i,j) for i in a for j in b])
assert divider(96_096_000, 24_000_000, 1000) == [4]
assert divider(96_096_001, 24_000_000, 1000) == []
