#ifndef VIRTUAL_JOINT_CONTROL_H
#define VIRTUAL_JOINT_CONTROL_H

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

enum {
    JOINT_MAX = 1000,
    JOINT_STEP = 4,
    JOINT_TIMEOUT = 150,
    JOINT_INPUT_CAP = 64,
    JOINT_OUTPUT_CAP = 72
};

/* 0으로 초기화한다. 수용된 명령이 없을 때와 HOLD에서는 active가 거짓이다. */
struct joint {
    uint32_t seq;
    int target;
    int pos;
    uint64_t updated_ms;
    uint64_t accepted_ms;
    bool active;
};

struct input_line {
    char text[JOINT_INPUT_CAP];
    size_t used;
    bool bad;
};

struct command {
    uint32_t seq; /* 예약값 0은 형식 오류다. */
    int target;   /* 절댓값 1001은 한계를 넘었다는 표식이다. */
};

enum reply_kind {
    REPLY_OK, REPLY_LIMIT, REPLY_HOLD, REPLY_STALE, REPLY_FORMAT
};

struct reply {
    enum reply_kind kind;
    uint32_t seq;
    int applied;
    int pos;
    uint64_t tick;
};

/* LF를 받으면 형식 오류를 포함해 한 명령을 반환한다. */
bool input_byte(struct input_line *line, uint8_t byte, struct command *out);

/* 단조 증가하는 ms 시각을 쓴다. HOLD 진입 순간에만 true를 반환한다. */
bool joint_advance(struct joint *j, uint64_t now, struct reply *event);

/* 같은 시각의 joint_advance를 먼저 실행한 뒤 호출한다. */
struct reply joint_command(struct joint *j, struct command c);

/* LF를 포함하고 마지막 널 문자를 제외한 출력 길이. 버퍼는 JOINT_OUTPUT_CAP 바이트. */
size_t reply_text(const struct reply *r, char *out);

#endif
