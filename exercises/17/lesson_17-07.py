def to_chw(src,h,w,c):
    assert len(src) == h*w*c
    return [src[(y*w+x)*c+k]
            for k in range(c) for y in range(h) for x in range(w)]

def to_hwc(src,h,w,c):
    assert len(src) == h*w*c
    return [src[k*h*w+y*w+x]
            for y in range(h) for x in range(w) for k in range(c)]

source = [1,11,21,2,12,22,3,13,23,4,14,24]
packed = to_chw(source,2,2,3)
print("shape only",source[:4])
print("red",packed[:4],"blue",packed[8:])
assert packed[9] == source[5] == 22
for h,w,c in [(2,2,3),(1,3,1),(2,3,2)]:
    pixels = list(range(h*w*c))
    out = to_chw(pixels,h,w,c)
    assert to_hwc(out,h,w,c) == pixels
    print(h,w,c,"same order",out==pixels)
