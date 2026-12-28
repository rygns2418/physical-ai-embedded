# 페이지를 가로지르는 읽기
# 16바이트 페이지를 쓰는 소형 모형이다. table의 인덱스가 가상 페이지 번호이고 각 원소는 읽을 수 있는 물리 프레임 번호다. −1 또는 표 밖은 접근할 수 없다. 가상 주소 start부터 size바이트의 물리 주소 목록을 반환하라. 하나라도 잘못되면 "FAULT", 길이 0은 빈 목록이다. 인수 start와 size는 음수가 아니다.
def solve(table, start, size):
    out = []
    for va in range(start, start + size):
        p, off = divmod(va, 16)
        if p >= len(table) or table[p] < 0:
            return "FAULT"
        out.append(table[p]*16 + off)
    return out


# (상황, 입력 인수, 기대 결과)
cases = [
    ('프레임 0', ([0], 3, 2), [3, 4]),
    ('불연속', ([4, 1], 14, 4), [78, 79, 16, 17]),
    ('끝에 딱 맞음', ([2, -1], 15, 1), [47]),
    ('권한 경계', ([2, -1], 15, 2), 'FAULT'),
    ('표 밖', ([0], 16, 1), 'FAULT'),
    ('빈 읽기', ([], 3, 0), []),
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
