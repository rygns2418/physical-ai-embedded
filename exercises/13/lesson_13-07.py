from math import sin, cos, pi, dist
def tip(a,b):
    return .3*cos(a)+.2*cos(a+b), .3*sin(a)+.2*sin(a+b)
def dot(a,b):
    return sum(x*y for x,y in zip(a,b))
dq, force, h = (1.,-.5), (2.,4.), 1e-6
for b in (pi/2, 0.):
    x,y = tip(0,b)
    cols = [(-y,x),(-.2*sin(b),.2*cos(b))]
    v = [dot(row,dq) for row in zip(*cols)]
    tau = [dot(col,force) for col in cols]
    p1 = tip(h*dq[0], b+h*dq[1])
    estimate = [(p1[0]-x)/h,(p1[1]-y)/h]
    assert dist(v,estimate) < 1e-6
    assert abs(dot(dq,tau)-dot(v,force)) < 1e-9
    print("torque", [round(t,3) for t in tau],
          "power", round(dot(v,force),3))
