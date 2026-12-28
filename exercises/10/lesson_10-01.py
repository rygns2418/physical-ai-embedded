deadline = 800
jobs = [(0, 60, 750), (1000, 1120, 1850), (2000, 2100, 2800)]
misses = 0
for release, start, finish in jobs:
    response = finish - release
    slack = deadline - response
    misses += slack < 0
    print(start - release, response, slack)
print("misses", misses)
