pulses = [(10, 25), (90, 130), (180, 200), (300, 315)]
period = 100
for begin, end in pulses:
    poll = ((begin + period - 1) // period) * period
    print(begin, poll if poll < end else 'miss', begin + 8)
