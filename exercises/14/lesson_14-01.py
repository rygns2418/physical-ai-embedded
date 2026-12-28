def resolve(ns, name):
    return name if name.startswith("/") else ns.rstrip("/")+"/"+name
pub = (resolve("/arm","angle"), "Float64")
subs = [("/base","angle","Float64"),
        ("/base","/arm/angle","Float32"),
        ("/arm","angle","Float64")]
for ns, name, kind in subs:
    key = resolve(ns, name)
    print(key, kind, key == pub[0], kind == pub[1])
