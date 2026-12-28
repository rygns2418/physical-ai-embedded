# 센서 드라이버의 실패 경로 복구
# ops는 (자원 이름, 획득 성공 여부) 목록이며 이름은 서로 다르다. 첫 실패에서 처리를 중단하고 ("FAIL", 해제 순서 목록)을 반환하라. 모두 성공하면 분리 시점에 해제할 순서를 ("READY", 목록)으로 반환한다. 실패한 자원은 소유한 적이 없다.
def solve(ops):
    held = []
    state = "READY"
    for name, ok in ops:
        if not ok:
            state = "FAIL"
            break
        held.append(name)
    return state, held[::-1]


# (상황, 입력 인수, 기대 결과)
cases = [
    ('장치 없음', ([],), ('READY', [])),
    ('첫 실패', ([('mem', False)],), ('FAIL', [])),
    ('중간 실패', ([('mem', True), ('irq', False), ('app', True)],), ('FAIL', ['mem'])),
    ('정상 분리', ([('buf', True), ('irq', True)],), ('READY', ['irq', 'buf'])),
    ('등록만 실패', ([('clk', True), ('buf', True), ('irq', True), ('dev', False)],), ('FAIL', ['irq', 'buf', 'clk'])),
    ('한 자원', ([('clk', True)],), ('READY', ['clk'])),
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
