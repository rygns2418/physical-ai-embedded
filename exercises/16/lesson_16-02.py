rows = [(ep,t) for ep in range(6) for t in range(4)]
def check(rule):
    train = [r for r in rows if rule(*r)]
    test = [r for r in rows if not rule(*r)]
    leak = {e for e,t in train} & {e for e,t in test}
    print(len(train), len(test), "shared", sorted(leak))
check(lambda ep,t: t%2 == 0)
check(lambda ep,t: ep < 4)
