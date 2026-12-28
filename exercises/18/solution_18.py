# 차동구동 카트에 추종 명령 이식하기
# v는 mm/s, w는 rad/s이며 양수는 왼쪽 회전이다. 바퀴 간격 width는 mm, 두 바퀴의 속력 상한 limit는 mm/s이고 둘 다 양수다. 촬영 뒤 경과 시간 age가 0~80 ms 밖이면 (0, 0)을 반환하라. 유효하면 좌우 지면 속도를 구한 뒤 어느 한쪽이라도 한계를 넘을 때 두 값에 같은 비율을 곱하라. 마지막에 각각 round한 (왼쪽, 오른쪽)을 반환하라.
def solve(v, w, width, limit, age):
    if not 0 <= age <= 80:
        return (0, 0)
    half = w * width / 2
    left, right = v - half, v + half
    scale = limit / max(limit, abs(left), abs(right))
    return round(scale*left), round(scale*right)


# (상황, 입력 인수, 기대 결과)
cases = [
    ('직진과 기한 경계', (200, 0, 300, 400, 80), (200, 200)),
    ('제자리 회전', (0, 2, 300, 400, 0), (-300, 300)),
    ('속도 동시 제한', (300, 1, 400, 400, 10), (80, 400)),
    ('후진과 우회전', (-300, -1, 400, 400, 1), (-80, -400)),
    ('한 틱 초과', (300, 1, 400, 400, 81), (0, 0)),
    ('미래 관측', (100, 0, 400, 400, -1), (0, 0)),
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
