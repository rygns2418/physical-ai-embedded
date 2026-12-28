transitions = {
    ("free", "submit"): "writing",
    ("writing", "done"): "filled",
    ("filled", "sync_cpu"): "reader",
    ("reader", "read"): "reader",
    ("reader", "sync_device"): "free"}
def verify(events):
    state = "free"
    for i, event in enumerate(events.split(), 1):
        if (state, event) not in transitions:
            return f"step {i} rejects {event}"
        state = transitions[state, event]
    return state
cycle = "submit done sync_cpu read sync_device"
print(verify(cycle))
print(verify("submit done read"))
print(verify("submit submit"))
print(verify(cycle + " submit"))
