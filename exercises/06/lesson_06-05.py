def check(regs, size):
    issues = []
    if regs[0] % 8:
        issues.append('align')
    if any(regs[1:4]):
        issues.append('reserved')
    if not 0 < size <= 2 * 1024 * 1024:
        issues.append('size')
    return ','.join(issues) or 'pass'

print(check([0x44000008,0,0,0], 65536))
print(check([0x44000004,0,1,0], 65536))
print(check([0x44000000,0,0,0], 2097153))
