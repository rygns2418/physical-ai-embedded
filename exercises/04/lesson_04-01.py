raw = [1, 0, 1, 0, 0, 0, 0, 1, 0, 1, 1, 1]
stable = candidate = False
run = 0
for ms, pin in enumerate(raw):
    pressed = pin == 0
    run = run + 1 if candidate == pressed else 1
    candidate = pressed
    if run >= 3 and stable != candidate:
        stable = candidate
        print(ms, 'press' if stable else 'release')
