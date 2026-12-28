# 희소한 불량을 놓치는 검사 모델
# rows는 (정수 점수, 실제 불량 여부 0 또는 1)이다. 점수가 후보 임계값 이상이면 불량으로 분류한다. 누락 1건은 miss 비용, 오경보 1건은 비용 1이다. 비어 있지 않은 후보 중 비용이 가장 작은 임계값을 고르되 동률이면 작은 값을 택하라. (임계값, 총비용, 누락 수, 오경보 수)를 반환한다.
def solve(rows, thresholds, miss):
    choices = []
    for t in thresholds:
        fn = sum(y == 1 and s < t for s,y in rows)
        fp = sum(y == 0 and s >= t for s,y in rows)
        choices.append((miss*fn + fp, t, fn, fp))
    cost, t, fn, fp = min(choices)
    return t, cost, fn, fp


# (상황, 입력 인수, 기대 결과)
cases = [
    ('경계 포함', ([(5, 1)], [5], 3), (5, 0, 0, 0)),
    ('오경보', ([(8, 0), (9, 1)], [7, 9], 2), (9, 0, 0, 0)),
    ('누락 우선', ([(4, 1), (6, 0), (5, 0)], [4, 7], 4), (4, 2, 0, 2)),
    ('비용 변경', ([(4, 1), (6, 0), (5, 0)], [4, 7], 1), (7, 1, 1, 0)),
    ('동률', ([(3, 1), (4, 0)], [5, 3], 1), (3, 1, 0, 1)),
    ('모두 정상', ([(8, 0), (2, 0)], [5, 10], 3), (10, 0, 0, 0)),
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
