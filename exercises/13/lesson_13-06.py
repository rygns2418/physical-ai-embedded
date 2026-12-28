camera, encoder = 1.00, 1.03
speed, age_ms = .5, 40
wa, wb = 1/.02**2, 1/.01**2
def fuse(x):
    return (wa*x + wb*encoder)/(wa+wb)
aligned = camera + speed*age_ms/1000
print(f"raw={fuse(camera):.3f} m")
print(f"aligned={fuse(aligned):.3f} m")
print(f"shift={1000*(fuse(aligned)-fuse(camera)):.1f} mm")
