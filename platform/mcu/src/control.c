#include "control.h"



static bool digit(char c)
{
    return c >= '0' && c <= '9';
}

/* C, 순번, 목표 사이에는 공백 한 칸씩만 허용한다. */
static struct command parse(const char *p)
{
    const struct command bad = {0};
    uint32_t seq = 0;
    int magnitude = 0;

    if (*p++ != 'C' || *p++ != ' ' || !digit(*p)) {
        return bad;
    }
    while (digit(*p)) {
        uint32_t d = (uint32_t)(*p++ - '0');
        if (seq > (2147483647u - d) / 10u) {
            return bad;
        }
        seq = 10u * seq + d;
    }
    if (seq == 0 || *p++ != ' ') {
        return bad;
    }

    bool negative = *p == '-';
    if (negative || *p == '+') {
        ++p;
    }
    if (!digit(*p)) {
        return bad;
    }
    while (digit(*p)) {
        /* 긴 십진수는 범위 초과만 기억하고 남은 자리도 끝까지 검사한다. */
        if (magnitude <= JOINT_MAX) {
            magnitude = 10 * magnitude + (*p - '0');
            if (magnitude > JOINT_MAX) {
                magnitude = JOINT_MAX + 1;
            }
        }
        ++p;
    }
    if (*p != '\0') {
        return bad;
    }
    return (struct command){seq, negative ? -magnitude : magnitude};
}

bool input_byte(struct input_line *line, uint8_t byte, struct command *out)
{
    if (byte != '\n') {
        if (byte < 32 || byte > 126 || line->used >= sizeof line->text - 1u) {
            line->bad = true;
        } else if (!line->bad) {
            line->text[line->used++] = (char)byte;
        }
        return false;
    }

    line->text[line->used] = '\0';
    *out = line->bad ? (struct command){0} : parse(line->text);
    line->used = 0;
    line->bad = false;
    return true;
}

static struct reply snapshot(const struct joint *j, enum reply_kind kind)
{
    return (struct reply){kind, j->seq, j->target, j->pos, j->updated_ms};
}

static int step_position(int pos, int goal, int dt)
{
    int distance = dt * JOINT_STEP;
    int delta = goal - pos;
    if (delta > distance)
        delta = distance;
    else if (delta < -distance)
        delta = -distance;
    return pos + delta;
}

bool joint_advance(struct joint *j, uint64_t now, struct reply *event)
{
    if (now <= j->updated_ms) {
        return false;
    }

    uint64_t before = j->updated_ms;
    j->updated_ms = now;
    if (!j->active) {
        return false;
    }

    /* 지연된 호출도 149 ms까지만 이동한다. 150 ms 경계에서는 정지가 우선이다. */
    uint64_t age = now - j->accepted_ms;
    bool expired = age >= JOINT_TIMEOUT;
    uint64_t until = expired ? j->accepted_ms + JOINT_TIMEOUT - 1u : now;
    j->pos = step_position(j->pos, j->target, (int)(until - before));

    if (!expired) {
        return false;
    }
    j->target = j->pos;
    j->active = false;
    *event = snapshot(j, REPLY_HOLD);
    return true;
}

struct reply joint_command(struct joint *j, struct command c)
{
    if (c.seq == 0) {
        return (struct reply){.kind = REPLY_FORMAT};
    }
    if (c.seq <= j->seq) {
        return (struct reply){.kind = REPLY_STALE, .seq = c.seq};
    }

    int applied = c.target;
    if (applied > JOINT_MAX) {
        applied = JOINT_MAX;
    } else if (applied < -JOINT_MAX) {
        applied = -JOINT_MAX;
    }
    j->seq = c.seq;
    j->target = applied;
    j->accepted_ms = j->updated_ms;
    j->active = true;
    return snapshot(j, applied == c.target ? REPLY_OK : REPLY_LIMIT);
}

/* Also runs before there is a C library or RTOS on the target. */
static char *decimal(char *p, uint64_t n)
{
    char tmp[20];
    unsigned len = 0;
    do {
        tmp[len++] = (char)('0' + n % 10);
        n /= 10;
    } while (n);
    while (len) *p++ = tmp[--len];
    return p;
}

static char *integer(char *p, int value)
{
    if (value < 0) *p++ = '-';
    return decimal(p, value < 0 ? 0u - (unsigned)value : (unsigned)value);
}

size_t reply_text(const struct reply *r, char *out)
{
    _Static_assert(JOINT_OUTPUT_CAP >= 66, "room for sequence, signed fields and uint64 tick");
    bool error = r->kind == REPLY_FORMAT || r->kind == REPLY_STALE;
    const char *mode = r->kind == REPLY_FORMAT ? "FORMAT" :
                       r->kind == REPLY_STALE ? "STALE" :
                       r->kind == REPLY_HOLD ? "HOLD" :
                       r->kind == REPLY_LIMIT ? "LIMIT" : "OK";
    char *p = out;
    *p++ = error ? 'E' : 'S';
    *p++ = ' ';
    p = decimal(p, r->seq);
    if (!error) {
        *p++ = ' ';
        p = integer(p, r->applied);
        *p++ = ' ';
        p = integer(p, r->pos);
        *p++ = ' ';
        p = decimal(p, r->tick);
    }
    *p++ = ' ';
    while (*mode) *p++ = *mode++;
    *p++ = '\n';
    *p = 0;
    return (size_t)(p - out);
}
