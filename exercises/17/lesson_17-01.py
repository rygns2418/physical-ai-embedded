from math import ceil
from statistics import mean
infer = [21]*18 + [25, 57]
total = sorted(6+4+x+3 for x in infer)
def percentile(p):
    if not 0 < p <= 1 or not total:
        raise ValueError("invalid sample or percentile")
    return total[ceil(len(total)*p)-1]
assert percentile(1) == max(total)
print("mean", mean(total), "p95", percentile(.95), "max", max(total))
miss = sum(x>40 for x in total)
print(f"miss={miss}/{len(total)} ({miss/len(total):.1%})")
