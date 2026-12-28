from math import atan, tan, sqrt, pi
q, cmd, gain = 0., 0., 4.
errors = []
for tick in range(400):
    target = .2 + .1*tick*.01
    if tick % 5 == 0:
        assert abs(target-q) < pi/2
        u = round(320 + 500*tan(target-q))
        assert 0 <= u < 640
        cmd = max(-1.2,min(1.2,gain*atan((u-320)/500)))
    if tick >= 100:
        errors.append(target-q)
    q += .01*cmd
rms = sqrt(sum(e*e for e in errors)/len(errors))
print(f"RMS={rms:.4f} final={errors[-1]:.4f}")
print("pass",rms <= .04)
