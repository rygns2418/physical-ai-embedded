# 두 로그에서 마감 위반 가려내기
# jobs와 done은 각각 (번호, 예정 µs), (번호, 완료 µs) 목록이다. 각 목록 안에서 번호가 유일하다. jobs 순서대로 결과 문자열 목록을 반환하라. 출력이 없으면 MISS, 예정 전 출력은 EARLY, 경과가 limit 초과면 LATE, 나머지는 OK다. 대응하는 작업이 없는 출력은 무시한다.
def solve(jobs, done, limit):
    out = []
    stamps = dict(done)
    for key, due in jobs:
        if key not in stamps:
            out.append("MISS")
            continue
        age = stamps[key] - due
        out.append("EARLY" if age < 0 else "LATE" if age > limit else "OK")
    return out


# (상황, 입력 인수, 기대 결과)
cases = [
    ('뒤집힌 순서', ([(1, 0), (2, 10)], [(2, 12), (1, 6)], 5), ['LATE', 'OK']),
    ('동시 완료', ([(1, 100)], [(1, 100)], 0), ['OK']),
    ('상한', ([(4, 10)], [(4, 30)], 20), ['OK']),
    ('누락', ([(3, 0)], [(2, 1)], 1), ['MISS']),
    ('선행', ([(1, 10)], [(1, 9)], 2), ['EARLY']),
    ('빈 시험', ([], [(7, 2)], 2), []),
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
