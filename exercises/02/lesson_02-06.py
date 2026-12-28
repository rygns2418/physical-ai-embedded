for clean, invalidate in [(False, False), (True, False), (True, True)]:
    ram, cache = 10, 20
    if clean:
        ram = cache
    sent = ram
    ram = 30
    if invalidate:
        cache = None
    read = ram if cache is None else cache
    print(sent, read)
