# 진동 기록기의 과부하 정책
# events에는 시간순 (ms, 동작)이 들어온다. +는 넣기, -는 최대 한 건 꺼내기다. 용량 cap에 도달하면 새 입력을 버린다. 꺼낼 때 측정 후 지난 시간이 ttl을 넘으면 해당 값을 버리고 이번 차례를 끝낸다. 같은 시각에는 목록 순서를 지킨다. (전달한 표본의 생성 시각 목록, 가득 차 거부한 수, 만료 수)를 반환하라.
def solve(events, cap, ttl):
    from collections import deque
    q, sent = deque(), []
    full = late = 0
    for t, op in events:
        if op == "+":
            if len(q) == cap:
                full += 1
            else:
                q.append(t)
        elif q:
            stamp = q.popleft()
            if t - stamp > ttl:
                late += 1
            else:
                sent.append(stamp)
    return sent, full, late


# (상황, 입력 인수, 기대 결과)
cases = [
    ('빈 큐', ([(1, '-')], 2, 5), ([], 0, 0)),
    ('기한 경계', ([(1, '+'), (6, '-')], 1, 5), ([1], 0, 0)),
    ('포화', ([(0, '+'), (1, '+'), (2, '-')], 1, 5), ([0], 1, 0)),
    ('오래된 표본', ([(0, '+'), (4, '+'), (5, '-')], 2, 2), ([], 0, 1)),
    ('동시 순서', ([(0, '+'), (0, '-'), (0, '+')], 1, 0), ([0], 0, 0)),
    ('혼합', ([(0, '+'), (1, '+'), (2, '+'), (3, '-'), (3, '-')], 2, 2), ([1], 1, 1)),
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
