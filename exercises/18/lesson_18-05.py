from math import atan, tan, sqrt, pi
demo = [(-.2,-1.2),(-.1,-.6),(.1,.6),(.2,1.2)]
fit = sum(e*u for e,u in demo)/sum(e*e for e,u in demo)
def evaluate(k,v):
    q, errors = 0., []
    for i in range(80):
        target = .2 + v*i*.05
        assert abs(target-q) < pi/2
        u = round(320 + 500*tan(target-q))
        assert 0 <= u < 640
        if i >= 20:
            errors.append(target-q)
        speed = k*atan((u-320)/500)
        q += .05*max(-1.2,min(1.2,speed))
    return sqrt(sum(e*e for e in errors)/len(errors))
for k in (4.,fit):
    print(round(k,1), [round(evaluate(k,v),4) for v in (.1,.18)])
