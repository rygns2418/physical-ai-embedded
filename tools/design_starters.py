"""Derive the incomplete course tree and worked examples from the tested code."""

# Keep the student ZIP small and editable: every task lives in the actual module.
TASKS = [
 ("firmware", "mcu/src/control.c", "static int step_position", "bool joint_advance", """
static int step_position(int pos, int goal, int dt)
{
    /* TODO 01: Move at most JOINT_STEP * dt towards goal, without passing it. */
    (void)goal;
    (void)dt;
    return pos;
}
"""),
 ("zephyr", "bsp/boards/others/axis_f103/axis_f103.dts", "&usart2 {", None, """
/* TODO 02: enable USART2 on PA2 TX/PA3 RX for the ST-LINK VCP, 115200 8N1. */
"""),
 ("linux-system", "linux/limit.dtso", "\t\t\tbook-axis {", "\n\t\t};", """
            /* TODO 03: describe book-axis with compatible, book,limit-mrad and status. */
"""),
 ("feedback", "arm/control.py", "def feedback(", "def response(", """
def feedback(ref, last, gain=0.65):
    # TODO 04: compute the next position command with limit().
    raise NotImplementedError("04 feedback")
"""),
 ("motion", "arm/geometry.py", "def inverse(", "def line(", """
def inverse(xy):
    # TODO 05: positive elbow, radians to mrad, reject unreachable points.
    raise NotImplementedError("05 inverse")
"""),
 ("edge-ai", "arm/learn.py", "def compress(", "def expand(", """
def compress(weights, bits=8):
    # TODO 06: symmetric per-output codes, one scale per row.
    raise NotImplementedError("06 compress")
""")
]


def create(files):
    tasks, changed = {}, {}
    for name, path, start, stop, blank in TASKS:
        text = files[path].decode("utf8")
        a = text.index(start)
        b = text.index(stop, a) if stop else len(text)
        tasks[name] = {"file": path, "answer": text[a:b].rstrip(), "blank": blank.strip("\n")}
        changed[path] = text.replace(tasks[name]["answer"], tasks[name]["blank"], 1).encode("utf8")
    changed["README.md"] = ("# 실습용 소스 이용 안내\n\n"
                            "이 파일은 직접 작성할 여섯 부분이 비어 있는 실습용 소스다. "
                            "각 단계의 TODO를 채우면 다음 단계에서 해당 파일을 그대로 사용한다. "
                            "전체 코드를 먼저 실행하려면 웹 교과서에서 완성 예제 ZIP을 받아 별도 폴더에 푼다. "
                            "먼저 [실습 설계표](COURSE.md)를 읽는다. NUCLEO가 없을 때에는 [가상 MCU 대체 절차](virtual.md)를 따른다.\n\n"
                            + "\n".join(f"- {k:02d}단계 · [설계 안내](design/{key}.md) · `{obj['file']}` · `python3 check.py {k}`"
                                        for k, (key, obj) in enumerate(tasks.items()))
                            + "\n\n" + files["README.md"].decode("utf8")).encode("utf8")
    return tasks, changed