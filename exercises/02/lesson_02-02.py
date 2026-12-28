def locations(n, slots, size, prefix):
    return [prefix + str(i) if i < slots else f'sp+{(i-slots)*size}'
            for i in range(n)]

for profile in [(4, 4, 'r'), (8, 8, 'x')]:
    print(*locations(9, *profile))
