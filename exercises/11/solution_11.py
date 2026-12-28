# 재전송 구간을 넘는 계수기
# 마지막으로 승인한 번호 last와 도착한 (번호, 측정 후 경과 시간 ms) 목록을 받는다. 지난 시간이 0~20 ms인 프레임만 확인한다. 256을 법으로 한 전진 거리가 1~127이면 승인해 기준을 갱신한다. 0, 128, 역방향은 거부한다. 승인 번호 목록을 반환하라.
def solve(last, frames):
    accepted = []
    for seq, age in frames:
        delta = (seq - last) % 256
        if 0 <= age <= 20 and 0 < delta < 128:
            accepted.append(seq)
            last = seq
    return accepted


# (상황, 입력 인수, 기대 결과)
cases = [
    ('순환', (254, [(255, 1), (0, 2), (1, 3)]), [255, 0, 1]),
    ('중복', (8, [(8, 1), (9, 1), (9, 0)]), [9]),
    ('경계', (0, [(128, 2), (127, 2)]), [127]),
    ('역방향', (2, [(255, 1)]), []),
    ('유효 시간 밖', (3, [(5, 21), (4, 20), (6, -1)]), [4]),
    ('여러 번 전진', (0, [(100, 0), (200, 0), (44, 0)]), [100, 200, 44]),
]

passed = 0
for name, args, expected in cases:
    try:
        got = solve(*args)
        if got == expected:
            passed += 1
            print("✓", name)
        else:
            print("×", name, "입력", args, "기대", expected, "결과", got)
    except Exception as error:
        print("×", name, type(error).__name__, error)
print(f"{passed}/{len(cases)} 통과")
