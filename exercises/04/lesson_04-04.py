for mode in range(4):
    cpol, cpha = divmod(mode, 2)
    first = 'rise' if cpol == 0 else 'fall'
    second = 'fall' if cpol == 0 else 'rise'
    print(mode, cpol, (first, second)[cpha])
print((1 + 6) * 8 / 8, 'us')
