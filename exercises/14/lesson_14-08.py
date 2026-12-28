def trace(workers, same_group, blocking):
    busy = int(blocking)
    held = {"timer"} if blocking else set()
    group = "timer" if same_group else "response"
    blocked = []
    if workers <= busy:
        blocked.append("worker")
    if group in held:
        blocked.append("group")
    if blocked:
        return "+".join(blocked)
    arrival, service = 3, 1
    return f"done@{arrival+service}ms"

for n in (1,2):
    for same in (True,False):
        print(n,same,trace(n,same,True))
print("async",trace(1,True,False))
assert trace(2,True,True) == "group"
assert trace(1,False,True) == "worker"
assert trace(1,True,False) == "done@4ms"
