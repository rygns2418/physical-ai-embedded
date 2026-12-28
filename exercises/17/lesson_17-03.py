xs = [-3., -.17, 0., .13, 3.]
for s in [.02, .05]:
    raw = [round(x/s) for x in xs]
    q = [max(-128, min(127,r)) for r in raw]
    restored = [v*s for v in q]
    err = [abs(a-b) for a,b in zip(xs,restored)]
    print(s, q)
    print("clipped", sum(a!=b for a,b in zip(raw,q)),
          "max", round(max(err),3))
