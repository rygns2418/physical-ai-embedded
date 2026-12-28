free, remote = [0, 1], []
for action in ["send","send","send","return","send"]:
    result = action
    if action == "send":
        if free:
            remote.append(free.pop(0))
        else:
            result = "busy"
    elif remote:
        free.append(remote.pop(0))
    assert sorted(free + remote) == [0, 1]
    print(result, len(free), len(remote))
