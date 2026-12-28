# 빠른 물체가 얇은 벽을 통과하는 오류
# 점의 초기 위치 x는 mm, 속도 v는 mm/ms, 한 단계 길이 dt는 ms다. 고정 벽은 양 끝을 포함한 [left, right]이다. 처음 접촉하는 시각을 스텝 시작 기준 µs 정수로 반올림해 반환하라. 시작할 때 이미 닿아 있으면 0, 접촉이 없으면 −1이다. dt는 양수다.
def solve(x, v, dt, left, right):
    if left <= x <= right:
        return 0
    if v == 0:
        return -1
    face = left if v > 0 else right
    t = (face - x) / v
    return round(t*1000) if 0 <= t <= dt else -1


# (상황, 입력 인수, 기대 결과)
cases = [
    ('관통', (0, 10, 1, 4, 5), 400),
    ('반대 방향', (10, -8, 1, 4, 6), 500),
    ('끝에 닿음', (2, 2, 1, 4, 6), 1000),
    ('내부 정지', (4, 0, 1, 4, 6), 0),
    ('바깥 정지', (7, 0, 1, 4, 6), -1),
    ('멀어짐', (2, -1, 5, 4, 6), -1),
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
