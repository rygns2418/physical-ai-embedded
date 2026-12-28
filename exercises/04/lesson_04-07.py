def convert(x, first, second):
    x1, y1 = first
    x2, y2 = second
    if x1 == x2:
        raise ValueError('same code')
    if not min(x1, x2) <= x <= max(x1, x2):
        return None
    return y1 + (x-x1) * (y2-y1) / (x2-x1)

lo, hi = (620, 500), (3620, 3000)
checks = [(1226, 1000), (2414, 2000), (3020, 2500)]
errors = []
for code, known in checks:
    measured = convert(code, lo, hi)
    errors.append(measured - known)
    print(code, f'{measured:.1f}', f'{errors[-1]:+.1f}')
print('max mV', max(map(abs, errors)))
assert convert(620, hi, lo) == 500
assert convert(3621, lo, hi) is None
try:
    convert(620, lo, lo)
except ValueError as reason:
    print(reason)
