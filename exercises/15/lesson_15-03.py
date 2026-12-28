h, v, dt = .03, -2., .020
for e in (0., .5, 1.):
    hit = -h/v
    assert 0 <= hit <= dt
    rebound = -e*v
    end = rebound*(dt-hit)
    clipped = max(0.,h+v*dt)
    print(f"e={e:.1f} end={1000*end:.1f}mm",
          f"energy={100*(rebound/v)**2:.0f}%",
          f"gap={1000*(end-clipped):.1f}mm")
