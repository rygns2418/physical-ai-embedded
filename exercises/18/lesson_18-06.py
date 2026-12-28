from math import tau, radians, isclose
def angle(raw, zero, cpr, sign):
    return sign*(raw-zero)*tau/cpr
drivers = [(100,4096,1,[100,612,-412]),
           (500,8192,-1,[500,-524,1524])]
count = 0
angles = [0,45,-45]
for z,c,s,values in drivers:
    assert c > 0 and s in (-1,1)
    assert len(values) == len(angles)
    for raw,deg in zip(values,angles):
        measured = angle(raw,z,c,s)
        assert isclose(measured,radians(deg),abs_tol=1e-6)
        count += 1
def valid(age):
    return 0 <= age <= 80
for age,ok in [(-1,False),(0,True),(80,True),(81,False)]:
    assert valid(age) == ok
    count += 1
print("passed",count)
