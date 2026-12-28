costs = [3,8,2]
free = [0]*len(costs)
for sample in range(4):
    ready = 0
    for j,cost in enumerate(costs):
        begin = max(free[j],ready)
        ready = begin + cost
        free[j] = ready
    print(sample, free)
print("serial",4*sum(costs),"pipeline",free[-1])
