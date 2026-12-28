groups = {"uart": {"default": ["P2"], "sleep": []},
          "spi": {"default": ["P2", "P3"], "sleep": []}}
def inspect(changes):
    state = {"uart":"default", "spi":"sleep"}
    for device, mode in changes:
        state[device] = mode
        owners = {}
        for dev, selected in state.items():
            for pin in groups[dev][selected]:
                owners.setdefault(pin, set()).add(dev)
        conflict = sorted(p for p in owners if len(owners[p]) > 1)
        print(device, mode, ",".join(conflict) or "clear")
on = ("spi", "default")
off = ("uart", "sleep")
inspect([on, off])
inspect([off, on])
