from collections import deque

q, drop, seen = deque(), [], []
capacity = 3
for tick in range(8):
    if len(q) == capacity:
        drop.append(tick)
    else:
        q.append(tick)
    if tick % 2 and q:
        seen.append(q.popleft())
print(seen, drop, list(q))
assert len(seen) + len(drop) + len(q) == 8
