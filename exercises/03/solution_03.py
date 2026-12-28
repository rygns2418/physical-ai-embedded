# 업데이트 후에도 유지되는 설정 영역
# 플래시의 바이트 구간 [0, 256)에서 [224, 256)은 설정용이다. parts는 순서가 정해지지 않은 (시작, 길이) 목록이다. 시작은 4의 배수이고 길이는 양수여야 한다. 범위를 벗어나거나 겹치면 "BAD", 정상이면 [0, 224) 안의 미사용 바이트 총량을 반환하라.
def solve(parts):
    end = used = 0
    for start, size in sorted(parts):
        if start < end or start % 4 or size <= 0 or start + size > 224:
            return "BAD"
        end = start + size
        used += size
    return 224 - used


# (상황, 입력 인수, 기대 결과)
cases = [
    ('빈 이미지', ([],), 224),
    ('순서와 빈틈', ([(20, 4), (0, 9)],), 211),
    ('인접', ([(0, 8), (8, 216)],), 0),
    ('부분 중첩', ([(4, 9), (12, 4)],), 'BAD'),
    ('예약 영역', ([(220, 5)],), 'BAD'),
    ('정렬 위반', ([(2, 4)],), 'BAD'),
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
