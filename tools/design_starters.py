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


# Unit at which a TODO is filled, then the unit that runs the stage check.
UNITS = {"firmware": (1,1), "zephyr": (5,5), "linux-system": (8,9),
         "feedback": (12,12), "motion": (13,13), "edge-ai": (17,17)}


def create(files):
    tasks, changed = {}, {}
    for name, path, start, stop, blank in TASKS:
        text = files[path].decode("utf8")
        a = text.index(start)
        b = text.index(stop, a) if stop else len(text)
        unit, checked = UNITS[name]
        tasks[name] = {"file": path, "unit": unit, "checked": checked, "answer": text[a:b].rstrip(), "blank": blank.strip("\n")}
        changed[path] = text.replace(tasks[name]["answer"], tasks[name]["blank"], 1).encode("utf8")
    intro = [
        "# 시작 코드 이용 안내", "",
        "18개 단원 실습은 한 프로젝트다. 이 폴더(`student/platform`)를 계속 사용한다. "
        "아래 여섯 개 파일은 해당 단원에서 표시된 TODO를 채운 뒤 이어 쓴다. "
        "브라우저 연습문제의 답은 이 폴더에 옮기지 않는다. "
        "전체 동작을 먼저 보려면 웹에서 완성 코드 ZIP을 받아 다른 폴더에 푼다.", "",
        "[실습 순서표](COURSE.md) · [준비물](MATERIALS.md) · [보드가 없을 때](virtual.md)", "",
        "| 종합설계 | 작성 단원 | 수정할 파일 | 검사할 때 |",
        "| --- | --- | --- | --- |",
    ]
    for i,(key,task) in enumerate(tasks.items(),1):
        intro.append(f"| [{i}단계 안내](design/{key}.md) | {task['unit']:02}단원 | "
                     f"`{task['file']}` | {task['checked']:02}단원 · `python3 check.py {i}` |")
    changed["README.md"] = ("\n".join(intro)+"\n\n").encode("utf8")+files["README.md"]
    return tasks, changed