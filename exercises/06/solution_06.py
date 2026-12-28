# 부팅 시간의 첫 이상 구간 찾기
# 각 로그는 한 시계로 잰 네 표식 ROM, DDR, LOADER, OS의 ms 목록이다. 길이가 4가 아니면 "MISSING", 어느 쪽이든 시각이 감소하면 "CLOCK"을 반환한다. 그 뒤 구간 시간이 기준보다 budget 이상 더 걸린 첫 구간의 도착 표식 이름을 반환하라. 해당 구간이 없으면 "OK"다. budget은 양수다.
def solve(base, observed, budget):
    names = ["ROM", "DDR", "LOADER", "OS"]
    if len(base) != 4 or len(observed) != 4:
        return "MISSING"
    def gaps(row):
        return [b-a for a,b in zip(row, row[1:])]
    a, b = gaps(base), gaps(observed)
    if min(a+b) < 0:
        return "CLOCK"
    for i, (ref, actual) in enumerate(zip(a,b), 1):
        if actual - ref >= budget:
            return names[i]
    return "OK"


# (상황, 입력 인수, 기대 결과)
cases = [
    ('원점만 이동', ([0, 2, 7, 10], [6, 8, 13, 16], 3), 'OK'),
    ('첫 구간', ([0, 2, 7, 10], [0, 5, 10, 13], 3), 'DDR'),
    ('여러 원인', ([0, 2, 7, 10], [0, 2, 12, 20], 3), 'LOADER'),
    ('마지막 구간', ([0, 2, 7, 10], [0, 2, 7, 13], 3), 'OS'),
    ('기록 누락', ([0, 2, 7, 10], [0, 2], 3), 'MISSING'),
    ('역행 우선', ([0, 2, 7, 10], [0, 6, 5, 14], 3), 'CLOCK'),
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
