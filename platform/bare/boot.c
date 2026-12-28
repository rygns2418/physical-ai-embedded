/* Chapters 3 and 4 use the same reset sequence, board driver and control.c. */
#include "board.h"
#include "control.h"

typedef uint32_t word;
extern word stack_top, data_rom, data_start, data_end, bss_start, bss_end;
static struct joint axis;
static struct input_line line;

static void fault(void) { for (;;) {} }
void reset(void);
static volatile word ticks;
static void tick(void) { ++ticks; }

/* Only SysTick is enabled. There are no external interrupt handlers. */
__attribute__((section(".vectors"),used))
const word vectors[] = {
    (word)&stack_top, (word)reset, (word)fault, (word)fault,
    (word)fault, (word)fault, (word)fault, 0, 0, 0, 0, (word)fault,
    (word)fault, 0, (word)fault, (word)tick
};

void *memset(void *dst, int byte, size_t len)
{
    unsigned char *p = dst;
    for (size_t i = 0; i < len; ++i) p[i] = (unsigned char)byte;
    return dst;
}

static void send(const char *s)
{
    while (*s) serial_write((uint8_t)*s++);
}

#ifndef LIVE_UART
static volatile word sample_ms = 20; /* a nonzero .data initializer */
static void number(int n)
{
    if (n < 0) { serial_write('-'); n = -n; }
    if (n >= 10) number(n / 10);
    serial_write((uint8_t)('0' + n % 10));
}

static void lesson(void)
{
    struct command cmd;
    struct reply event;
    for (const char *p = "C 1 240\n"; *p; ++p)
        if (input_byte(&line, (uint8_t)*p, &cmd)) (void)joint_command(&axis, cmd);
    send("ms,target,pos\n");
    for (word ms = 0; ms <= 100; ms += sample_ms) {
        (void)joint_advance(&axis, ms, &event);
        number(ms); serial_write(',');
        number(axis.target); serial_write(',');
        number(axis.pos); serial_write('\n');
    }
    for (;;) __asm volatile("wfi");
}
#else
static void reply(const struct reply *r)
{
    char text[JOINT_OUTPUT_CAP];
    reply_text(r, text);
    send(text);
}

static void lesson(void)
{
    struct reply event;
    struct command cmd;
    uint32_t last = 0;
    uint64_t elapsed = 0;
    REG(0xe000e014u) = timer_reload();
    REG(0xe000e018u) = 0;
    REG(0xe000e010u) = 7; /* core clock, interrupt, counter enable */
    send("READY MCU\n");
    for (;;) {
        /* 32-bit aligned reads are atomic here. The ISR only increments ticks. */
        uint32_t now = ticks;
        elapsed += (uint32_t)(now - last);
        last = now;
        if (joint_advance(&axis, elapsed, &event)) reply(&event);
        uint8_t byte;
        if (serial_read(&byte) && input_byte(&line, byte, &cmd)) {
            struct reply result = joint_command(&axis, cmd);
            reply(&result);
        }
    }
}
#endif

void reset(void)
{
    const word *src = &data_rom;
    for (word *p = &data_start; p < &data_end; ++p) *p = *src++;
    for (word *p = &bss_start; p < &bss_end; ++p) *p = 0;
    REG(0xe000ed08u) = (word)vectors;
    serial_init();
    lesson();
}
