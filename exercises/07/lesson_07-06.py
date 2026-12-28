boards = {"A": "uart-a", "B": "uart-b"}
common = {"init", "sensor"}
runtime = {"sensor": {"decoder"}}
for board, driver in boards.items():
    for debug in (False, True):
        image = common | {driver}
        if debug:
            image.add("trace")
        image |= runtime["sensor"]
        print(board, *sorted(image))
