def expected(counts, pitch=5):
    if not counts or pitch <= 0:
        raise ValueError("invalid input")
    last = counts[0]
    edge = last + pitch
    hits = []
    for now in counts[1:]:
        if now < last:
            raise ValueError("reverse or reset")
        while now >= edge:
            hits.append(edge)
            edge += pitch
        last = now
    return hits
counts = [0,4,9,9,16,21,23,30]
edges = expected(counts)
observed = [5,10,20,25,30]
print("expected", edges)
print("missing", sorted(set(edges)-set(observed)))
assert edges == [5,10,15,20,25,30]
assert expected([9,9,9]) == []
try:
    expected([0,9,8])
except ValueError as ex:
    print(ex)
