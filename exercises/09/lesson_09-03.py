pending = [("encoder", True), ("sensor", False)]
for now in [12, 35]:
    retry = []
    for device, valid in pending:
        if not valid:
            state = "bad-property"
        elif now < 30:
            state = "defer"
            retry.append((device, valid))
        else:
            state = "ready"
        print(now, device, state)
    pending = retry
