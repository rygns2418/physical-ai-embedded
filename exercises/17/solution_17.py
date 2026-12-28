# 작은 보드에 들어갈 추론 버퍼 계산
# 각 버퍼는 (첫 단계, 마지막 단계, 바이트 수)다. 두 단계는 포함하며 단계 번호는 0 이상이다. 각 크기를 align의 배수로 따로 올리고 같은 단계에 필요한 양을 더한다. (최대 바이트 수, 처음 최대인 단계)를 반환하라. 빈 목록이면 (0, 0)이다. align과 크기는 양수다.
def solve(buffers, align):
    changes = {}
    for start, end, n in buffers:
        size = (n + align - 1) // align * align
        changes[start] = changes.get(start, 0) + size
        changes[end+1] = changes.get(end+1, 0) - size
    used = peak = when = 0
    for step in sorted(changes):
        used += changes[step]
        if used > peak:
            peak, when = used, step
    return peak, when


# (상황, 입력 인수, 기대 결과)
cases = [
    ('개별 올림', ([(0, 0, 3), (0, 0, 5)], 4), (12, 0)),
    ('마지막에 겹침', ([(0, 2, 8), (2, 3, 7)], 8), (16, 2)),
    ('재사용 가능', ([(0, 0, 4), (1, 1, 5)], 4), (8, 1)),
    ('동률', ([(2, 3, 8), (5, 6, 8)], 4), (8, 2)),
    ('긴 간격', ([(0, 1, 5), (1000, 1000, 10)], 3), (12, 1000)),
    ('빈 그래프', ([], 8), (0, 0)),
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
