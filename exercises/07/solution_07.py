# 현장 데이터 수집기의 부팅 의존성
# ready는 처음부터 쓸 수 있는 기능 이름 목록이다. rules는 (새 기능, 필요한 모든 기능 목록)의 쌍이다. 한 차례마다 직전까지 준비된 기능으로 가능한 모든 기능을 동시에 열고, 목표 goal이 처음 준비되는 차례를 반환하라. 처음부터 가능하면 0, 더 이상 변화가 없으면 −1이다.
def solve(ready, rules, goal):
    have = set(ready)
    turn = 0
    while goal not in have:
        new = {k for k, deps in rules if set(deps) <= have} - have
        if not new:
            return -1
        have.update(new)
        turn += 1
    return turn


# (상황, 입력 인수, 기대 결과)
cases = [
    ('내장', (['fs'], [], 'fs'), 0),
    ('직렬', (['bus'], [('disk', ['bus']), ('root', ['disk'])], 'root'), 2),
    ('병렬', ([], [('a', []), ('b', []), ('c', ['a', 'b'])], 'c'), 2),
    ('순환', ([], [('disk', ['root']), ('root', ['disk'])], 'root'), -1),
    ('한 곳만 내장', (['disk'], [('root', ['disk']), ('disk', ['root'])], 'root'), 1),
    ('누락', (['bus'], [('root', ['bus', 'fs'])], 'root'), -1),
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
