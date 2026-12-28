# 유량계의 타이머 캡처 복원
# 1틱이 1 µs인 8비트 증가 카운터에서 연속 에지 a, b를 읽는다. 별도 감시기가 두 에지 사이의 시간 상한 bound를 µs로 제공한다. 상한이 256 이상이거나 복원 간격이 0 또는 상한 초과이면 "UNKNOWN"을 반환하라. 나머지는 한 바퀴당 pulses개 에지를 기준으로 분당 회전수의 정수부를 반환하라. pulses는 양수다.
def solve(a, b, bound, pulses):
    dt = (b - a) % 256
    if bound >= 256 or not 0 < dt <= bound:
        return "UNKNOWN"
    return 60_000_000 // (dt * pulses)


# (상황, 입력 인수, 기대 결과)
cases = [
    ('일반', (10, 110, 110, 20), 30000),
    ('한 번 순환', (250, 14, 25, 30), 100000),
    ('상한과 일치', (9, 16, 7, 7), 1224489),
    ('동일 값', (10, 10, 40, 3), 'UNKNOWN'),
    ('긴 공백', (10, 12, 260, 2), 'UNKNOWN'),
    ('시계 불일치', (4, 50, 45, 8), 'UNKNOWN'),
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
