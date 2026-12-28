clock = 72_000_000
psc = 71
for arr in (999, 99, 9):
    ticks = arr + 1
    hz = clock / ((psc + 1) * ticks)
    ccr = round(ticks * 0.333)
    print(f'{hz:.8g}', ccr, f'{100*ccr/ticks:.1f}%')
