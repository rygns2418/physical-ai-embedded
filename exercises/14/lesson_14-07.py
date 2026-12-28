edges = {
    "NEW":{"accept":"ACCEPTED"},
    "ACCEPTED":{"start":"EXECUTING","accept_cancel":"CANCELING"},
    "EXECUTING":{"accept_cancel":"CANCELING","ok":"SUCCEEDED","error":"ABORTED"},
    "CANCELING":{"cleanup":"CANCELED","ok":"SUCCEEDED","error":"ABORTED"}
}
events = [("A","accept"),("A","start"),("B","accept"),
          ("A","accept_cancel"),("B","start"),("B","ok"),
          ("A","cleanup"),("B","accept_cancel")]
states, errors = {}, []
for name,event in events:
    old = states.get(name,"NEW")
    new = edges.get(old,{}).get(event)
    if new is None:
        errors.append((name,old,event))
        continue
    states[name] = new
    print(name, old, "->", new)
print("invalid", errors)
assert states == {"A":"CANCELED","B":"SUCCEEDED"}
assert len(errors) == 1
