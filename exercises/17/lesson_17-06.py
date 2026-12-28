results = [(12,50,68),(11,40,70),(13,60,100),
           (14,110,105),(15,100,130)]
last, ttl = -1, 35
accepted = []
for seq, stamp, now in results:
    age = now-stamp
    if age < 0:
        reason = "clock"
    elif age > ttl:
        reason = "expired"
    elif seq <= last:
        reason = "old"
    else:
        reason = "use"
        accepted.append(seq)
        last = seq
    print(seq, age, reason)
print(accepted)
