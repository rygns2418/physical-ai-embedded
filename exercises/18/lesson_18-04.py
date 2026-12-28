events = {0:(0,0),50:(1,50),90:(0,0),190:(2,100),200:(4,200)}
last, stamp, ttl = -1, None, 80
idle = []
for now in range(0,231,10):
    if now in events:
        seq,t = events[now]
        ok = seq > last and 0 <= now-t <= ttl
        if ok:
            last,stamp = seq,t
        print(now, "accept" if ok else "reject",seq)
    if stamp is None or now-stamp > ttl:
        idle.append(now)
print("idle ms",idle)
