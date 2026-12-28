# 두 센서 토픽을 한 번씩 짝짓기
# cam과 depth에는 각 센서의 고유한 측정 시각이 ms 단위로 담겨 있다. 카메라 시각이 이른 순서대로 아직 쓰지 않은 가장 가까운 깊이 표본을 고른다. 동률이면 이른 시각을 선택하고 차이가 tol 이하여야 한다. (카메라 시각, 깊이 시각) 목록을 반환하라. 두 시계는 동기화돼 있다.
def solve(cam, depth, tol):
    free = set(depth)
    pairs = []
    for t in sorted(cam):
        if not free:
            break
        s = min(free, key=lambda x: (abs(x-t), x))
        if abs(s-t) <= tol:
            pairs.append((t,s))
            free.remove(s)
    return pairs


# (상황, 입력 인수, 기대 결과)
cases = [
    ('동률', ([10], [12, 8], 2), [(10, 8)]),
    ('재사용 금지', ([0, 2], [1], 1), [(0, 1)]),
    ('기록 역전', ([20, 10], [21, 11], 1), [(10, 11), (20, 21)]),
    ('표본 없음', ([10], [], 3), []),
    ('정확 일치', ([1, 3], [2, 3], 0), [(3, 3)]),
    ('탐욕 선택', ([3, 5], [1, 4], 2), [(3, 4)]),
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
