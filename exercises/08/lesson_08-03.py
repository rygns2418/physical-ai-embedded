width = {10: 0, 20: 1, 30: 2}
cells = [10, 20, 3, 30, 1, 7]
i = 0
while i < len(cells):
    provider = cells[i]
    i += 1
    n = width[provider]
    if i + n > len(cells):
        raise ValueError("truncated reference")
    print(provider, cells[i:i+n])
    i += n
