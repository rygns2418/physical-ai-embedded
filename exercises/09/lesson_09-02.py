supported = {"lab,enc-v1"}
devices = [("A", ["lab,enc-v2"], True),
           ("B", ["lab,enc-v1"], False),
           ("C", ["lab,enc-v2", "lab,enc-v1"], True)]
for label, ids, ready in devices:
    if supported.isdisjoint(ids):
        result = "unmatched"
    elif not ready:
        result = "probe-error"
    else:
        result = "bound"
    print(label, result)
