from pathlib import Path

dt, count, gain = 0.01, 200, 3.0
target = [0.6 if k < 100 else 0.2 for k in range(count)]
curves = []
for delay, color in [(0, "#09876e"), (3, "#4250cc"), (6, "#b74609")]:
    y = [0.0]
    for k, r in enumerate(target):
        seen = y[max(0, k-delay)]
        u = max(-1, min(1, r + gain*(r-seen)))
        y.append(y[-1] + dt*(u-y[-1])/0.1)
    area = dt*sum(abs(r-z) for r, z in zip(target, y))
    print(f"{delay*10} ms  max={max(y):.4f}  min={min(y):.4f}  IAE={area:.4f}")
    curves.append((f"{delay*10} ms", color, y))

svg = ['<svg xmlns="http://www.w3.org/2000/svg" width="900" height="470">',
       '<rect width="100%" height="100%" fill="white"/>',
       '<g font-family="sans-serif" font-size="15" fill="#253248">']
for value in [-0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8, 1.0]:
    h = 290-240*value
    svg.append(f'<path d="M60 {h} H860" stroke="#e1e5ee"/>')
    svg.append(f'<text x="12" y="{h+5}">{value}</text>')
for k in range(0, count+1, 50):
    svg.append(f'<text x="{48+4*k}" y="418">{k*dt:.1f}s</text>')
svg.append('<text x="60" y="448">Time (s) / normalized speed</text>')
svg.append('<path d="M60 146 H460 V242 H860" stroke="#202938" '
           'fill="none" stroke-dasharray="6 5" stroke-width="2"/>')
svg.append('<text x="60" y="28">Target (dashed)</text>')
for j, (label, color, y) in enumerate(curves):
    points = " ".join(f"{60+4*k},{290-240*v:.2f}" for k,v in enumerate(y))
    svg.append(f'<text x="{270+140*j}" y="28" fill="{color}">{label}</text>')
    svg.append(f'<polyline points="{points}" stroke="{color}" '
               'stroke-width="2.5" fill="none"/>')
svg.append('</g></svg>')
Path("tracking.svg").write_text("".join(svg), encoding="utf-8")
