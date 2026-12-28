ops, size = 2e9, 80e6
for tops, gbps in [(1,20), (2,20), (1,40), (2,40)]:
    compute = 1000*ops/(tops*1e12)
    transfer = 1000*size/(gbps*1e9)
    floor = max(compute,transfer)
    print(tops, gbps, "ms", compute, transfer, floor)
