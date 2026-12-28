rate, cost_us = 8000, 3500
for n in (16, 32, 64):
    fill_us = n * 1_000_000 / rate
    oldest = (n - 1) * 1_000_000 / rate + cost_us
    print(n, f'{fill_us - cost_us:.0f}', f'{oldest:.0f}', cost_us < fill_us)
