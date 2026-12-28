mhz = 72
budget_us = 30
for cost in (1, 3, 5):
    cycles = 800 + 400 * cost
    left = budget_us * mhz - cycles
    print(cost, cycles, f'{cycles / mhz:.2f}', left)
