# 밸브 제어기의 적분 포화 방지
# 오차 e마다 P=2e, 후보 적분값 J=I+e다. P+J가 상한 hi를 넘고 e>0이거나 하한 lo보다 작고 e<0이면 I를 유지한다. 이외에는 I를 J로 갱신한다. P+I를 [lo,hi]로 제한한 출력 목록과 마지막 I를 튜플로 반환하라.
def solve(errors, integral, lo, hi):
    out = []
    for e in errors:
        p = 2*e
        j = integral + e
        trial = p + j
        if not ((trial > hi and e > 0) or (trial < lo and e < 0)):
            integral = j
        out.append(min(hi, max(lo, p + integral)))
    return out, integral


# (상황, 입력 인수, 기대 결과)
cases = [
    ('선형', ([1, 1], 0, -5, 5), ([3, 4], 2)),
    ('정확한 경계', ([2], 0, -6, 6), ([6], 2)),
    ('양의 포화', ([3, 3, 0], 0, -5, 5), ([5, 5, 0], 0)),
    ('비대칭', ([-1, 1], 0, 0, 10), ([0, 3], 1)),
    ('한계에서 복귀', ([-1], 10, -5, 5), ([5], 9)),
    ('빈 입력', ([], 2, -4, 4), ([], 2)),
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
