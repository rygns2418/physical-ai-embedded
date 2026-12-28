Q = {"start":{"short":0.,"long":0.},"mid":{"finish":0.}}
gamma, alpha = .8, 1.
steps = [("start","short",1,None),
         ("start","long",0,"mid"),
         ("mid","finish",3,None)]
for epoch in range(3):
    for s,a,r,n in steps:
        future = 0 if n is None else max(Q[n].values())
        Q[s][a] += alpha*(r+gamma*future-Q[s][a])
    v = Q["start"]
    print(epoch+1, round(v["long"],2), max(v,key=v.get))
