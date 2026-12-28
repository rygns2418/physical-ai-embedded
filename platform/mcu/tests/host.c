/* Zephyr 없이 동일한 파서, 상태 전이, 출력 문자열을 검사한다. */
#include "control.h"

#include <assert.h>
#include <stdio.h>
#include <string.h>

static struct input_line line;
static struct joint axis;
static struct reply event;

static struct command read_command(const char *text)
{
    struct command c;
    while (*text) {
        bool done = input_byte(&line, (uint8_t)*text++, &c);
        assert(!done);
    }
    bool done = input_byte(&line, '\n', &c);
    assert(done);
    return c;
}

static void expect(struct reply r, const char *expected)
{
    char actual[JOINT_OUTPUT_CAP];
    size_t count = reply_text(&r, actual);
    if (count != strlen(expected) || strcmp(expected, actual) != 0) {
        fprintf(stderr, "expected %sreceived %s", expected, actual);
        assert(0);
    }
    fputs(actual, stdout);
}

static void command(uint64_t now, const char *text, const char *expected)
{
    bool expired = joint_advance(&axis, now, &event);
    assert(!expired);
    expect(joint_command(&axis, read_command(text)), expected);
}

int main(void)
{
    /* 기동 후 대기와 경계 직전까지의 거부 응답은 만료 시각을 밀지 않는다. */
    command(1000, "C 1 1400", "S 1 1000 0 1000 LIMIT\n");
    command(1040, "C 1 -500", "E 1 STALE\n");
    command(1149, "C 2 0x10", "E 0 FORMAT\n");
    assert(axis.pos == 596 && axis.target == 1000 && axis.accepted_ms == 1000);
    assert(joint_advance(&axis, 1150, &event));
    expect(event, "S 1 596 596 1150 HOLD\n");
    assert(!joint_advance(&axis, 1150, &event));
    assert(!joint_advance(&axis, 1600, &event));

    /* 복구, 반대 방향 이동, 목표와의 차가 한 틱보다 작은 경우 */
    command(1600, "C 2 590", "S 2 590 596 1600 OK\n");
    command(1601, "C 3 590", "S 3 590 592 1601 OK\n");
    command(1602, "C 4 -1000", "S 4 -1000 590 1602 OK\n");
    command(1603, "C 1 0", "E 1 STALE\n");
    command(1604, "C 6 -1001", "S 6 -1000 582 1604 LIMIT\n");

    /* 범위와 프레임 경계. 잘린 명령과 유효한 접두부가 있는 과장문도 거부한다. */
    const char *bad[] = {
        "", "C 0 0", "C -2 5", "C 2147483648 0", "C 7", "C 7 -",
        "C 7 0 ", "C 7 1.0", "C 7 1\r", "C 7 999999999999999999x",
        "C 7 1111111111111111111111111111111111111111111111111111111111111111"
    };
    for (size_t i = 0; i < sizeof bad / sizeof bad[0]; ++i) {
        assert(read_command(bad[i]).seq == 0);
    }
    struct command tmp;
    assert(!input_byte(&line, 0, &tmp));
    assert(read_command("C 7 0").seq == 0);
    command(1605, "C 7 +1000", "S 7 1000 578 1605 OK\n");
    command(1605, "C 8 999999999999999999999", "S 8 1000 578 1605 LIMIT\n");

    /* 늦게 관측해도 기한 뒤 이동은 없다. 부팅 후 32비트 ms 경계도 통과한다. */
    assert(joint_advance(&axis, 1800, &event));
    expect(event, "S 8 1000 1000 1800 HOLD\n");
    command(4294967294ULL, "C 2147483647 -999", "S 2147483647 -999 1000 4294967294 OK\n");
    assert(joint_advance(&axis, 4294967444ULL, &event));
    expect(event, "S 2147483647 404 404 4294967444 HOLD\n");
    puts("control OK");
    return 0;
}
