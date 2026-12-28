from math import atan, tan, pi
def observe(e):
    if abs(e) >= pi/2:
        return None
    u = round(320 + 500*tan(e))
    return u if 0 <= u < 640 else None
for true_error in (0.,.1,.7):
    u = observe(true_error)
    if u is None:
        print("lost", true_error)
        continue
    for cx in (320,330):
        estimate = atan((u-cx)/500)
        print(u,cx,f"{estimate:.5f}")
assert observe(atan(-320/500)) == 0
assert observe(atan(320/500)) is None
assert observe(pi) is None
