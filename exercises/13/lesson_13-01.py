from math import sin, cos, radians, dist

def rot(p, a):
    x, y = p
    return cos(a)*x - sin(a)*y, sin(a)*x + cos(a)*y

p, t, a = (.20, .05), (.40, .10), radians(90)
v = rot(p, a)
b = tuple(x+y for x,y in zip(v, t))
back = rot([x-y for x,y in zip(b, t)], -a)
for label, xy in [("vector", v), ("point", b), ("back", back)]:
    print(label, *(round(x, 3) for x in xy))
assert dist(back, p) < 1e-9
