# 창고 로봇의 최단 격자 경로
# grid는 너비가 같은 문자열 목록이고 빈칸은 점, 장애물은 #이다. 시작과 목적지는 (행, 열)이며 격자 안에 있다. 상하좌우로만 움직이는 점 로봇의 최소 이동 횟수를 반환하라. 두 지점 중 하나가 막혔거나 길이 없으면 −1이다.
def solve(grid, start, goal):
    from collections import deque
    if grid[start[0]][start[1]] == "#":
        return -1
    q = deque([(start, 0)])
    seen = {start}
    while q:
        (r,c), d = q.popleft()
        if (r,c) == goal:
            return d
        for a,b in ((r-1,c),(r+1,c),(r,c-1),(r,c+1)):
            if not (0 <= a < len(grid) and 0 <= b < len(grid[0])):
                continue
            if grid[a][b] == "." and (a,b) not in seen:
                q.append(((a,b), d+1))
                seen.add((a,b))
    return -1


# (상황, 입력 인수, 기대 결과)
cases = [
    ('직선', (['...'], (0, 0), (0, 2)), 2),
    ('우회', (['.#.', '...'], (0, 0), (0, 2)), 4),
    ('대각 금지', (['.#', '#.'], (0, 0), (1, 1)), -1),
    ('제자리', (['.'], (0, 0), (0, 0)), 0),
    ('막힌 출발', (['#.'], (0, 0), (0, 1)), -1),
    ('막힌 도착', (['.#'], (0, 0), (0, 1)), -1),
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
