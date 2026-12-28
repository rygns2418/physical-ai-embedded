words, mhz = 256, 50
for burst in (4, 16, 64):
    cycles = words + 4 * ((words + burst - 1) // burst)
    megabytes_per_s = words * 4 * mhz / cycles
    wait_us = (burst + 4) / mhz
    print(burst, f'{megabytes_per_s:.1f}', f'{wait_us:.2f}')
