records = {7: [100,170,480,1150],
           8: [1100,1180,1460,1700],
           9: [2100,2170,3050,3270]}
names = ["wake", "compute", "delivery"]
for seq, times in records.items():
    gaps = [b-a for a,b in zip(times, times[1:])]
    assert min(gaps) >= 0
    total = sum(gaps)
    if total > 1000:
        print(seq, total-1000, names[gaps.index(max(gaps))])
