from posixpath import dirname, join, normpath
def check(mode, files, line="#!/bin/sh"):
    if not mode & 0o111:
        return "init-not-executable"
    shell = line[2:]
    target = files.get(shell)
    if not target:
        return "missing-interpreter"
    path = normpath(join(dirname(shell), target))
    if path not in files:
        return "missing-interpreter"
    return "ready"
tree = {"/bin/sh": "busybox"}
print(check(0o644, tree))
print(check(0o755, tree))
tree["/bin/busybox"] = "static-elf"
print(check(0o755, tree))
print(check(0o755, tree, "#!/bin/sh" + chr(13)))
