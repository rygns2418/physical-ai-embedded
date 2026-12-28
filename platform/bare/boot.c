/* Cortex-M3, QEMU mps2-an385. Same state machine as the Zephyr application.
 * Only the virtual UART transmit path and reset vector are hardware dependent.
 * Simulation time below is an explicit input, independent of UART speed.
 */
#include "control.h"

/* The compiler can lower structure initialisation to a memset call. */
void *memset(void *dst, int byte, size_t len)
{
    unsigned char *p = dst;
    for (size_t i = 0; i < len; ++i) p[i] = (unsigned char)byte;
    return dst;
}

typedef uint32_t word;
extern word stack_top, data_rom, data_start, data_end, bss_start, bss_end;
static volatile word sample_ms = 20;  /* .data */
static struct joint axis;             /* .bss */

static void reset(void);
static void fault(void) { for (;;) {} }

__attribute__((section(".vectors"),used))
const word vectors[] = {
    (word)&stack_top, (word)reset, (word)fault, (word)fault
};

static volatile word *const uart = (volatile word *)0x40004000u;

static void put(char c)
{
    while (uart[1] & 1u) {}
    uart[0] = (unsigned char)c;
}

static void print_int(int n)
{
    /* Only small signed positions and the bounded sample times are printed. */
    if (n < 0) { put('-'); n = -n; }
    if (n >= 10) print_int(n / 10);
    put((char)('0' + n % 10));
}

static void reset(void)
{
    const word *src = &data_rom;
    for (word *p = &data_start; p < &data_end; ++p) *p = *src++;
    for (word *p = &bss_start; p < &bss_end; ++p) *p = 0;
    uart[4] = 217;
    uart[2] = 1;    /* enable TX */

    struct input_line line = {0};
    struct command cmd;
    struct reply event;
    /* Start with a byte stream in flash. Lab 2 will supply real UART input. */
    for (const char *p = "C 1 240\n"; *p; ++p) {
        if (input_byte(&line, (uint8_t)*p, &cmd))
            (void)joint_command(&axis, cmd);
    }
    for (word ms = 0; ms <= 100; ms += sample_ms) {
        (void)joint_advance(&axis, ms, &event);
        print_int(ms); put(',');
        print_int(axis.target); put(',');
        print_int(axis.pos); put('\n');
    }
    for (;;) __asm volatile("wfi");
}
