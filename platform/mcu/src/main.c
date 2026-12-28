#include <zephyr/device.h>
#include <zephyr/devicetree.h>
#include <zephyr/drivers/uart.h>
#include <zephyr/irq.h>
#include <zephyr/kernel.h>
#include <zephyr/sys/util.h>

#include <stdio.h>

#include "control.h"

#define JOINT_UART DT_ALIAS(joint_uart)
BUILD_ASSERT(DT_NODE_HAS_STATUS(JOINT_UART, okay), "Enable the joint-uart node in the board DTS or overlay");
BUILD_ASSERT(DT_PROP(JOINT_UART, current_speed) == 115200, "Expected 115200 baud");
BUILD_ASSERT(CONFIG_SYS_CLOCK_TICKS_PER_SEC == 1000, "Expected 1 ms kernel ticks");
BUILD_ASSERT(!IS_ENABLED(CONFIG_SMP), "This lab assumes one core");

static const struct device *const port = DEVICE_DT_GET(JOINT_UART);

/* C and D select the first and second logical axes on one physical board.
 * Each axis has a private sequence history and a separate expiry time. */
enum { AXES = 2 };
static struct joint axis[AXES];
static struct reply hold_event[AXES];
static volatile unsigned hold_mask;

/* Only the main thread touches the assembler. */
static struct input_line rx;
static struct command incoming;
static unsigned channel;
static bool complete, timing, snapshot;
static uint32_t count, previous, shortest = UINT32_MAX, longest;

static uint32_t advance_now(void)
{
    uint64_t now = (uint64_t)k_uptime_get();
    for (unsigned i = 0; i < AXES; ++i)
        if (joint_advance(&axis[i], now, &hold_event[i]))
            hold_mask |= 1u << i;
    return (uint32_t)now;
}

static void on_tick(struct k_timer *timer)
{
    ARG_UNUSED(timer);
    uint32_t now = k_cycle_get_32();
    if (count) {
        uint32_t gap = now - previous;
        if (gap < shortest) shortest = gap;
        if (gap > longest) longest = gap;
    }
    previous = now;
    ++count;
    advance_now();
}

K_TIMER_DEFINE(control_timer, on_tick, NULL);

static void poll_input(void)
{
    unsigned char byte;
    if (!complete && uart_poll_in(port, &byte) == 0) {
        if (!rx.used && !rx.bad) {
            channel = (byte == 'D') ? 1u : 0u;
            if (channel) byte = 'C';  /* reuse the single-axis parser */
        }
        bool query = byte == '\n' && !rx.bad && rx.used == 1;
        timing = query && rx.text[0] == 'T';
        snapshot = query && rx.text[0] == 'J';
        complete = input_byte(&rx, byte, &incoming);
    }
}

static void send_bytes(const char *text, size_t size)
{
    for (size_t i = 0; i < size; ++i) {
        uart_poll_out(port, (unsigned char)text[i]);
        /* HOLD 송신 때 다음 명령의 첫 바이트가 이미 도착할 수 있다. */
        poll_input();
    }
}

static void send_reply(const struct reply *r)
{
    char text[JOINT_OUTPUT_CAP];
    size_t size = reply_text(r, text);
    send_bytes(text, size);
}

int main(void)
{
    static const char ready[] = "READY MCU\n";
    if (!device_is_ready(port)) {
        return 1;
    }
    k_timer_start(&control_timer, K_MSEC(1), K_MSEC(1));
    send_bytes(ready, sizeof ready - 1u);

    for (;;) {
        poll_input();
        if (!complete && !hold_mask) continue;

        struct reply hold[AXES], response;
        bool received = complete, report = received && timing;
        bool read_pair = received && snapshot;
        int shoulder = 0, elbow = 0;
        uint32_t n = 0, lo = 0, hi = 0;
        unsigned int key = irq_lock();
        uint32_t sampled_ms = advance_now();
        unsigned notify = hold_mask;
        for (unsigned i = 0; i < AXES; ++i)
            if (notify & (1u << i)) hold[i] = hold_event[i];
        hold_mask = 0;
        if (read_pair) {
            /* Both positions have advanced to the same tick. No target is refreshed. */
            shoulder = axis[0].pos;
            elbow = axis[1].pos;
        } else if (report) {
            n = count;
            lo = count < 2 ? 0 : shortest;
            hi = longest;
        } else if (received) {
            response = joint_command(&axis[channel], incoming);
        }
        complete = false;
        irq_unlock(key);

        for (unsigned i = 0; i < AXES; ++i)
            if (notify & (1u << i)) send_reply(&hold[i]);
        if (read_pair) {
            char text[JOINT_OUTPUT_CAP];
            int len = snprintf(text, sizeof text, "J %u %d %d\n",
                               (unsigned)sampled_ms, shoulder, elbow);
            if (len > 0 && (size_t)len < sizeof text) send_bytes(text, (size_t)len);
        } else if (report) {
            char text[JOINT_OUTPUT_CAP];
            int len = snprintf(text, sizeof text, "T %u %u %u %u\n",
                               (unsigned)n, (unsigned)lo, (unsigned)hi,
                               (unsigned)sys_clock_hw_cycles_per_sec());
            if (len > 0 && (size_t)len < sizeof text) send_bytes(text, (size_t)len);
        } else if (received) {
            send_reply(&response);
        }
    }
}
