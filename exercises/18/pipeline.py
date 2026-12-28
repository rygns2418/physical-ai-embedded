from solution_18 import solve
from pathlib import Path
from struct import Struct

# 가상 카트 수신 시험이다. 장치로 명령을 보내지 않는다.
# 리틀 엔디언 순번 2바이트, 관측 시각 4바이트(ms), 횡오차 2바이트(mm),
# 앞 8바이트의 합을 256으로 나눈 나머지 1바이트. 순번과 시계는 순환하지 않는다.
WIRE = Struct("<HIhB")
GOLDEN = bytes.fromhex("""
    01 00 64 00 00 00 14 00 79
    02 00 96 00 00 00 64 00 fc
    03 00 c8 00 00 00 9c ff 66
    04 00 2c 01 00 00 ce ff fe
    05 00 5e 01 00 00 9c ff ff
    06 00 90 01 00 00 00 00 97
""")

# 브라우저는 파일 없이 실행한다. 로컬에서는 C가 쓴 파일을 우선 검증한다.
data = GOLDEN
source = "golden"
if "__file__" in globals():
    path = Path(__file__).with_name("telemetry.bin")
    if path.exists():
        data = path.read_bytes()
        assert data == GOLDEN, "telemetry.bin이 기준 바이트와 다르다"
        source = "telemetry.bin"
assert len(data) == WIRE.size * 6
frames = [data[i:i + WIRE.size] for i in range(0, len(data), WIRE.size)]
print(f"source={source} frames={len(frames)} bytes={len(data)}")

# 목표선이 왼쪽이면 횡오차와 회전 명령 모두 양수다. 오차 0에서 직진하도록
# 원점을 지나는 직선 w = k*x를 맞춘다. 입력은 mm, 출력은 rad/s다.
demo = [(-100, -1.01), (-50, -0.48), (0, 0.0), (50, 0.48), (100, 1.01)]
validation = [(-70, -0.72), (20, 0.20), (80, 0.78)]
gain = sum(x*w for x, w in demo) / sum(x*x for x, w in demo)


def mae(k):
    return sum(abs(k*x - w) for x, w in validation) / len(validation)


print(f"gain={gain:.4f} rad/s/mm MAE baseline={mae(0.008):.4f} "
      f"learned={mae(gain):.4f} rad/s")
assert abs(gain - 0.010) < 1e-12
assert mae(gain) < mae(0.008)


def receive(frame, now_ms, last):
    # 길이와 검사합을 먼저 확인한다. 단순 덧셈은 모든 손상을 검출하지 못한다.
    if len(frame) != WIRE.size:
        return "short", (0, 0), last
    seq, stamp, error, check = WIRE.unpack(frame)
    if sum(frame[:-1]) % 256 != check:
        return "damaged", (0, 0), last
    if seq <= last:
        return "sequence", (0, 0), last

    # 관측과 사용 시각은 같은 시계다. 기한과 바퀴 속력 제한은 학생 함수가 맡는다.
    age = now_ms - stamp
    wheels = solve(300, gain * error, 400, 400, age)
    if age < 0:
        return "future", wheels, last
    if age > 80:
        return "timeout", wheels, last
    return "ok", wheels, seq


# 5번 프레임의 횡오차 1비트를 뒤집는다. 그 뒤 온 정상본이 수용돼야 한다.
f1, f2, f3, f4, f5, f6 = frames
broken = bytearray(f5)
broken[6] ^= 1
# 시험명, 프레임, 사용 시각(ms), 기대 판정, 좌우 속도(mm/s), 마지막 수용 순번
trials = [
    ("normal",    f1,      110, "ok",       (260, 340), 1),
    ("age80",     f2,      230, "ok",       (80, 400),  2),
    ("duplicate", f2,      230, "sequence", (0, 0),     2),
    ("age81",     f3,      281, "timeout",  (0, 0),     2),
    ("age-1",     f4,      299, "future",   (0, 0),     2),
    ("recovery",  f4,      310, "ok",       (400, 200), 4),
    ("bit-flip",  broken,  350, "damaged",  (0, 0),     4),
    ("truncated", f5[:-1], 351, "short",    (0, 0),     4),
    ("right",     f5,      360, "ok",       (400, 80),  5),
    ("age0",      f6,      400, "ok",       (300, 300), 6),
]
last = accepted = peak = 0
for name, frame, now, status, wheels, seq in trials:
    result = receive(frame, now, last)
    assert result == (status, wheels, seq), (name, result, status, wheels, seq)
    state, (left, right), last = result
    accepted += int(state == "ok")
    peak = max(peak, abs(left), abs(right))
    print(f"{name} t={now}ms {state} wheels=({left},{right}) last={last}")

rejected = len(trials) - accepted
assert (accepted, rejected, peak) == (5, 5, 400)
print(f"accepted={accepted} rejected={rejected} peak={peak} mm/s")
print("pipeline OK")
