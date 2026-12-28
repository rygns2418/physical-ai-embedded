packages = {"sensor": (180, ["io"]), "log": (70, ["io"]),
            "io": (120, [])}
def size(selected):
    todo, seen = selected[:], set()
    while todo:
        name = todo.pop()
        if name not in seen:
            seen.add(name)
            todo.extend(packages[name][1])
    return sum(packages[n][0] for n in seen)
print(size(["sensor", "log"]))
print(size(["sensor"]))
print(size(["log"]))
