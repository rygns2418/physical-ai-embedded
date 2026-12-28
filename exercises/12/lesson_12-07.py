from cmath import sqrt
def label(rho):
    if abs(rho-1) < 1e-10:
        return "edge"
    return "decay" if rho < 1 else "growth"
def compare(k):
    current = abs(0.75 - 0.25*k)
    disc = sqrt(0.75**2 - k)
    roots = [(0.75 + sign*disc)/2 for sign in (-1,1)]
    delayed = max(abs(p) for p in roots)
    return label(current), label(delayed)
for k in (1, 3, 4, 5, 7, 8):
    print(k, *compare(k))
assert compare(4) == ("decay", "edge")
assert compare(7)[0] == "edge"
