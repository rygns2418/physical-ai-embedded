samples = [65400, 114, 64, 65500]
counts_per_turn = 500 * 4 * 10
position = 0
for old, new in zip(samples, samples[1:]):
    delta = (new-old+32768) % 65536 - 32768
    position += delta
    print(delta, round(position*360/counts_per_turn, 3))
