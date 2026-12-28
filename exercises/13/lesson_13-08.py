from math import sin, cos, pi, degrees, dist
def step(pose, left, right, width=.4):
    x,y,a = pose
    s = (left+right)/2
    half = (right-left)/(2*width)
    chord = s*(sin(half)/half if abs(half)>1e-9 else 1.)
    return (x+chord*cos(a+half), y+chord*sin(a+half), a+2*half)
origin = (0.,0.,0.)
p = origin
for l,r in [(1.,1.), (0.,.2*pi), (.1*pi,-.1*pi), (-.2,-.2)]:
    p = step(p,l,r)
    print(f"x={p[0]:.3f} y={p[1]:.3f} angle={degrees(p[2]):.1f}")
assert dist(p, (1.,.2,0.)) < 1e-9
assert dist(step(origin,1.,1.+1e-12), (1.,0.,0.)) < 1e-9
