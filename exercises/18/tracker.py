from math import atan, tan, sqrt, pi
from struct import Struct
wire = Struct(">HIH")
demo = [(-.2,-1.2), (-.1,-.6), (.1,.6), (.2,1.2)]
learned = sum(x*y for x,y in demo)/sum(x*x for x,y in demo)

def simulate(k, v, inject, log=False):
    q, cmd = 0., 0.
    last, stamp = -1, None
    queue, errors, idle = {}, [], []
    rejected = {"seq":0, "ttl":0, "length":0}
    for now in range(0, 4000, 10):
        target = .2 + v*now/1000
        e = target-q
        if now % 50 == 0:
            seq = now // 50
            assert abs(e) < pi/2
            u = round(320 + 500*tan(e))
            assert 0 <= u < 640
            frame = wire.pack(seq, now, u)
            delay = 0
            if inject:
                if seq in (22,23,24):
                    frame = None
                elif seq == 30:
                    delay = 70
                elif seq == 40:
                    delay = 120
                elif seq == 50:
                    frame = frame[:-1]
            if frame is not None:
                queue.setdefault(now+delay, []).append(frame)
        for raw in queue.pop(now, []):
            if len(raw) != wire.size:
                rejected["length"] += 1
                continue
            n, t, pixel = wire.unpack(raw)
            if not 0 <= now-t <= 80:
                rejected["ttl"] += 1
                continue
            if n <= last:
                rejected["seq"] += 1
                continue
            last, stamp = n, t
            cmd = max(-1.2, min(1.2, k*atan((pixel-320)/500)))
        if stamp is None or now-stamp > 80:
            cmd = 0.
            idle.append(now)
        if log and 1120 <= now <= 1260:
            print(now, last, now-stamp, round(cmd, 3))
        if now >= 1000:
            errors.append(e)
        q += cmd*.01
    rms = sqrt(sum(x*x for x in errors)/len(errors))
    return rms, max(map(abs, errors)), idle, rejected

for k in (4., learned):
    for v in (.10, .18):
        rms, peak, idle, bad = simulate(k, v, False)
        print(f"k={k:.1f} v={v:.2f} rms={rms:.4f} pass={rms<=.04}")
        assert not idle and sum(bad.values()) == 0
rms, peak, idle, bad = simulate(learned, .18, True)
print(f"fault rms={rms:.4f} peak={peak:.4f}", bad)
print("idle ms", idle)
assert idle == list(range(1140,1250,10)) + [1540,2040,2540]
assert bad == {"seq":1, "ttl":1, "length":1}
assert simulate(learned,.18,False)[0] <= .04
print("regression OK")
