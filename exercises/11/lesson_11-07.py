def split(mtu, count, ip=20, item=16):
    overhead = ip + 8 + 12
    capacity = (mtu - overhead) // item
    if capacity < 1:
        return "too-small"
    groups = []
    for start in range(0, count, capacity):
        n = min(count-start, capacity)
        assert overhead + n*item <= mtu
        groups.append((start, n))
    assert sum(n for _, n in groups) == count
    return groups
for size in [0, 91, 92, 182]:
    print(size, split(1500, size))
print(split(1500, 91, ip=40))
print(split(55, 1))
