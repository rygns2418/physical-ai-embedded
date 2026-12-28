from collections import deque
levels = ["BEST_EFFORT", "RELIABLE"]
for offered, pub in enumerate(levels):
    for requested, sub in enumerate(levels):
        print(pub, "->", sub, offered >= requested)
queue = deque(maxlen=3)
for stamp in range(0,100,20):
    queue.append(stamp)
print(list(queue), "oldest age", 100-queue[0])
