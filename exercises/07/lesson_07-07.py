from collections import Counter
def report(apps):
    refs = Counter(p for pages in apps.values() for p in pages)
    total = 0
    for app, pages in apps.items():
        rss = len(pages)*4
        pss = sum(4/refs[p] for p in pages)
        total += pss
        print(app, rss, round(pss, 2))
    assert abs(total-4*len(refs)) < 1e-8
    print("mapped", len(refs)*4)
apps = {"cam": [1,2,3,7,8], "log": [4,7,8]}
report(apps)
del apps["cam"]
report(apps)
report({})
