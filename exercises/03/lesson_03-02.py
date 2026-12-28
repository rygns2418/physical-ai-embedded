def align(addr, n):
    return (addr + n - 1) // n * n

flash, ram = 0x08000000, 0x20000000
data_size = 12
lma = align(flash + 101, 4)
vma = align(ram, 4)
bss = align(vma + data_size, 4)
print(hex(lma), hex(vma), hex(bss))
print(lma + data_size - flash, bss + 80 - ram)
