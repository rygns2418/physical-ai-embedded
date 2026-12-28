from itertools import product
masses = [.8, 1., 1.25]
biases = [-.05, 0., .05]
hits = {m:0 for m in masses}
for m,b in product(masses,biases):
    force = 2*(1-b)
    x = .5*force/m
    hits[m] += int(abs(x-1) <= .12)
for m in masses:
    print(m, hits[m], "/", len(biases))
print("total", sum(hits.values()), "/", len(masses)*len(biases))
