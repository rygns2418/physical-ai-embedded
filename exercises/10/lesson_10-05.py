from math import ceil
samples = [20] * 99 + [1250]
s = sorted(samples)
p99 = s[ceil(.99 * len(s)) - 1]
bins = [sum(x < 100 for x in s),
        sum(100 <= x <= 1000 for x in s),
        sum(x > 1000 for x in s)]
assert sum(bins) == len(s)
assert (max(s) > 1000) == (bins[-1] > 0)
print(sum(s) / len(s), p99, max(s))
print(bins)
