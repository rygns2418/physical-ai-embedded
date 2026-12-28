base = {"status":"disabled", "baud":115200}
a = {"status":"okay", "baud":230400}
b = {"baud":57600}
print(sorted(k for k in a if k in b and a[k] != b[k]))
for order in ((a, b), (b, a)):
    node = base.copy()
    for overlay in order:
        node.update(overlay)
    print(node["status"], node["baud"])
assert base == {"status":"disabled", "baud":115200}
