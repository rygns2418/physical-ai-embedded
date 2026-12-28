rows = [("known", "AB"), ("known","AB"),
        ("known", "AB"), ("known","AB"),
        ("new","BA")]
for mode in ("record", "always A"):
    totals = {}
    for scene, pred in rows:
        chosen = pred if mode=="record" else "AA"
        assert len(chosen) == 2 and set(chosen) <= {"A","B"}
        result = [int(a==b) for a,b in zip("AB",chosen)]
        totals.setdefault(scene, []).extend(result)
    rates = [sum(v)/len(v) for v in totals.values()]
    all_trials = [x for v in totals.values() for x in v]
    print(mode, rates, "all", sum(all_trials)/len(all_trials),
          "balanced", sum(rates)/len(rates))
