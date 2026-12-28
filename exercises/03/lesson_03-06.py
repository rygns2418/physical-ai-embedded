frames = {'main': 64, 'filter': 192, 'log': 320, 'format': 80}
paths = [('main','filter'), ('main','log'), ('main','log','format')]
for path in paths:
    peak = sum(frames[name] for name in path) + 96
    print('/'.join(path), peak, 512 - peak)
