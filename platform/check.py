"""Run from platform/. No hardware access. Steps 2 and 3 use your own builds."""
from pathlib import Path
import subprocess as sp
import sys
import tempfile

ROOT = Path(__file__).resolve().parent


def equal(actual, expected, why):
    if actual != expected:
        raise ValueError(f"{why} | 예상 {expected}, 실제 {actual}")


def run(*args):
    sp.run(args, check=True, cwd=ROOT)


def need(file):
    if not (ROOT/file).is_file():
        raise FileNotFoundError(f"먼저 실습서에 따라 {file} 빌드를 마치세요.")


def firmware():
    with tempfile.TemporaryDirectory() as d:
        exe = Path(d)/"axis-host"
        run("cc", "-std=c11", "-Wall", "-Wextra", "-Werror", "-Imcu/src",
            "mcu/src/control.c", "mcu/tests/host.c", "-o", exe)
        run(exe)


def zephyr():
    run(sys.executable, "mcu/tests/image.py","zephyr")


def virtual():
    path = "mcu/build-axis/zephyr/"
    need(path+"zephyr.elf")
    cfg = (ROOT/path/".config").read_text(encoding="utf8")
    for key in ['CONFIG_BOARD="axis_m3"', 'CONFIG_SYS_CLOCK_TICKS_PER_SEC=1000']:
        if key not in cfg.splitlines():
            raise ValueError("최종 설정에 필요한 항목이 없습니다. "+key)
    run(sys.executable, "mcu/tests/probe.py", "--elf", path+"zephyr.elf")


def linux():
    import os
    dtb = str(Path(os.environ.get('OUT', 'linux/out'))/'book.dtb')
    need(dtb)
    for prop, kind, expected in [("compatible", "s", "book,axis-limit-v1"),
                                 ("status", "s", "okay"), ("book,limit-mrad", "u", "800")]:
        value = sp.check_output(["fdtget", "-t", kind, dtb, "/book-axis", prop],
                                cwd=ROOT, text=True).strip()
        equal(value, expected, prop)
    run(sys.executable, "linux/smoke.py")
    run(sys.executable, "linux/chain_test.py")


def feedback():
    from arm.control import feedback, response
    for args, answer in [((600, 0), 390), ((600, 160), 446), ((-500, 200), -255),
                         ((300, 300), 300), ((-800, 500, 1.35), -800), ((800, -500, 1.35), 800)]:
        equal(feedback(*args), answer, f"feedback{args}")
    rows = list(response())
    equal([row[3] for row in rows[:4]], [0, 160, 320, 446], "관측 순서")
    equal(rows[-1][3], 600, "최종 위치")


def motion():
    from arm.geometry import chain, inverse, plan, TASK
    from arm.motion import rollout
    for q in [(0,0), (800,800), (-800,-800), (-175,250), (375,-32), (0,-800)]:
        equal(tuple(inverse(chain(q)[1])), q, f"왕복 변환 {q}")
    for xy in [(330, 0), (320, 0), (0,0), (0,280), (float("nan"), 0)]:
        try:
            inverse(xy)
        except ValueError:
            continue
        raise ValueError(f"{xy}는 도달할 수 없는 좌표입니다.")
    rows = list(rollout(plan(TASK)))
    equal(len(rows), 108, "경로 표본 수")
    if not all(rows[i][-1] < .2 for i in (35,71,107)):
        raise ValueError("작업점의 오차를 확인하세요.")


def edge_ai():
    from arm.learn import TRAIN, VALID, collect, fit, compress, expand, assess, predictor
    from arm.motion import rollout
    from arm.geometry import plan
    if set(TRAIN) & set(VALID):
        raise ValueError("시연 목적지 분리를 확인하세요.")
    model = compress([[0., 7., -7.], [3.5, 0., -3.5]], 4)
    equal(model["codes"], [[0,7,-7],[7,0,-7]], "4비트 정수 코드")
    equal(model["scales"], [1.,.5], "출력별 스케일")
    zero = compress([[0.,0.], [0.,0.]])
    equal(expand(zero), [[0.,0.], [0.,0.]], "0 가중치")
    w = fit(collect(TRAIN))
    for b in range(4,9):
        quant = compress(w, b)
        equal(quant["bits"], b, "비트 수")
        for row in quant["codes"]:
            if not all(isinstance(x,int) and abs(x) <= (1<<(b-1))-1 for x in row):
                raise ValueError(f"{b}비트 범위와 자료형을 확인하세요.")
    v = expand(compress(w))
    mae, mean, peak = assess(v)
    print(f"명령의 평균 절대 오차 {mae} mrad, 평균 도착 오차 {mean} mm, 최대 {peak} mm")
    if not peak < 1.0:
        raise ValueError("기본 시연의 8비트 가중치와 스케일을 확인하세요.")
    rows = list(rollout(plan(), predictor(v)))
    print("A, B, C 도착 오차(mm)", [round(rows[i][-1],3) for i in (35,71,107)])


if __name__ == "__main__":
    if sys.argv[1:] == ["2", "--virtual"]:
        virtual()
        print("2단계 · 가상 MCU 동작 확인")
        raise SystemExit(0)
    actions = [firmware, zephyr, linux, feedback, motion, edge_ai]
    if len(sys.argv) != 2 or sys.argv[1] not in "1 2 3 4 5 6 pc".split():
        raise SystemExit("python3 check.py 1~6 중 하나를 지정하세요. pc는 4~6단계를 순서대로 실행합니다.")
    for i in ([4,5,6] if sys.argv[1]=="pc" else [int(sys.argv[1])]):
        try:
            actions[i-1]()
        except (ValueError, OSError, NotImplementedError, sp.CalledProcessError) as exc:
            raise SystemExit(f"{i}단계 · {exc}") from None
        print(f"{i}단계 · 기본 설계 동작 확인")