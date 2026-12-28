"""카트의 회전 궤적을 적분한다. design_18.py 또는 solution_18.py와 같은 폴더에서 실행한다."""
from math import sin, cos, hypot
# 기본은 참조 풀이. 직접 완성했다면 아래 모듈 이름을 design_18로 바꾼다.
from solution_18 import solve

def drive(policy, gap=False):
    x = y = heading = 0.0
    stamp = None
    idle = []
    for now in range(0, 2000, 10):
        # 목표 명령은 50 ms마다 들어오고 제어기는 10 ms마다 실행한다.
        if now % 50 == 0 and not (gap and 500 <= now < 700):
            stamp = now
        age = now - stamp
        left, right = policy(300, 1.0, 400, 400, age)
        assert max(abs(left), abs(right)) <= 400
        if left == right == 0:
            idle.append(now)
        speed = (right + left) / 2
        omega = (right - left) / 400
        # 구간 내에서 일정한 바퀴 속도를 가정해 원호를 정확히 적분한다.
        angle = heading + omega * 0.01
        if abs(omega) < 1e-12:
            x += 0.01 * speed * cos(heading)
            y += 0.01 * speed * sin(heading)
        else:
            x += speed / omega * (sin(angle) - sin(heading))
            y += speed / omega * (cos(heading) - cos(angle))
        heading = angle
    return x, y, heading, idle

def clip_each(v, w, width, limit, age):
    if not 0 <= age <= 80:
        return 0, 0
    return tuple(max(-limit, min(limit, s)) for s in
                 (v-w*width/2, v+w*width/2))

for name, policy, gap in [('shared', solve, False), ('separate', clip_each, False),
                          ('dropout', solve, True)]:
    x, y, a, idle = drive(policy, gap)
    # 목표 원의 중심은 (0, 300)이다. 도착 시각 오차와 경로 오차를 분리한다.
    radial = abs(hypot(x, y-300) - 300)
    print(name, f"x={x:.2f} y={y:.2f} yaw={a:.3f} radial={radial:.2f} idle_ms={len(idle)*10}")
    if policy is solve:
        assert radial < 1e-6
        assert abs(a - (1.472 if gap else 1.6)) < 1e-6
    else:
        assert radial > 20
    assert idle == (list(range(540, 700, 10)) if gap else [])
print("cart OK")
