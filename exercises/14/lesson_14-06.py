rows = [(0,10,0.), (50,66,.08), (100,110,.20)]
a, b = rows[0], rows[-1]
def velocity(delta_ms):
    if delta_ms <= 0:
        raise ValueError("nonpositive elapsed time")
    return (b[2]-a[2])*1000/delta_ms
print("delay ms", [r-s for s,r,p in rows])
for rate in [1,2,4]:
    original = velocity(b[0]-a[0])
    replay = velocity((b[1]-a[1])/rate)
    print(rate, original, replay)
