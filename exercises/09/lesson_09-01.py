target = dict(arch="arm64", release="6.12", config="A")
cases = [
    dict(arch="x86_64", release="6.8", config="A"),
    dict(arch="arm64", release="6.12", config="B"),
    target.copy()]
for mod in cases:
    diff = [key for key in target if target[key] != mod.get(key)]
    print(",".join(diff) or "metadata-ok")
