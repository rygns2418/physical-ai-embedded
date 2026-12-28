# 확장 보드의 주소 변환 검사기
# 각 창은 (자식 시작, 부모 시작, 길이)다. 자식 주소 start부터 size바이트가 온전히 들어가는 창이 하나라면 부모 시작 주소로 환산하라. 없으면 "OUT", 둘 이상이면 "AMBIG", 요청 길이가 0 이하면 "SIZE"다. 주소 단위는 바이트이고 모든 창 길이는 양수다.
def solve(windows, start, size):
    if size <= 0:
        return "SIZE"
    matches = []
    for child, parent, length in windows:
        offset = start - child
        if 0 <= offset and offset + size <= length:
            matches.append(parent + offset)
    if not matches:
        return "OUT"
    return matches[0] if len(matches) == 1 else "AMBIG"


# (상황, 입력 인수, 기대 결과)
cases = [
    ('창 시작', ([(16, 64, 8)], 16, 1), 64),
    ('끝까지', ([(16, 64, 8)], 20, 4), 68),
    ('두 창에 걸침', ([(0, 80, 8), (8, 88, 8)], 7, 2), 'OUT'),
    ('두 후보', ([(0, 16, 20), (8, 80, 8)], 8, 1), 'AMBIG'),
    ('구멍', ([(8, 80, 8)], 7, 2), 'OUT'),
    ('빈 범위', ([], 0, 0), 'SIZE'),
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
