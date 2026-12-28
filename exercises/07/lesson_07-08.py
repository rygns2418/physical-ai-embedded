def publish(steps):
    handle = visible = confirmed = 4
    ready = False
    for op in steps:
        if op == "file":
            ready = True
        elif op == "rename":
            if not ready:
                print("missing-file-sync")
                return
            visible = 5
        elif op == "dir":
            confirmed = visible
        elif op == "open":
            handle = visible
        print(op, handle, visible, confirmed)
publish(["file", "rename", "dir", "open"])
publish(["rename"])
