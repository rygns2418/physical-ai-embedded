# 온도 기록계의 비트 해독기
# 상위 바이트 hi가 먼저 온다. 16비트 워드의 비트 15는 오류, 14~3은 12비트 2의 보수 온도, 2~0은 무시할 상태다. 오류가 있으면 "ERR"을, 정상이면 1카운트당 125 m°C로 환산한 정수 밀리섭씨도를 반환하라. 입력은 각각 0~255다.
def solve(hi, lo):
    word = (hi << 8) | lo
    if word & 0x8000:
        return "ERR"
    raw = (word >> 3) & 0xfff
    if raw >= 0x800:
        raw -= 4096
    return raw * 125


# (상황, 입력 인수, 기대 결과)
cases = [
    ('영점', (0, 0), 0),
    ('상태만 켜짐', (0, 7), 0),
    ('양의 끝', (63, 248), 255875),
    ('음의 끝', (64, 0), -256000),
    ('영하 한 눈금', (127, 255), -125),
    ('오류 우선', (128, 8), 'ERR'),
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
