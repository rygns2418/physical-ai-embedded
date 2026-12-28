from math import acos, atan2, sin, cos, degrees
a, b = .30, .20
for x, y in [(.3,.2), (.5,0), (.51,0)]:
    c = (x*x + y*y - a*a - b*b)/(2*a*b)
    if abs(c) > 1 + 1e-10:
        print("outside")
        continue
    q = acos(max(-1, min(1, c)))
    if abs(sin(q)) < 1e-7:
        print("boundary")
        continue
    for j in (q, -q):
        i = atan2(y,x) - atan2(b*sin(j), a+b*cos(j))
        check_x = a*cos(i) + b*cos(i+j)
        check_y = a*sin(i) + b*sin(i+j)
        assert abs(check_x-x) < 1e-9 and abs(check_y-y) < 1e-9
        print(round(degrees(i),2)+0.0, round(degrees(j),2))
