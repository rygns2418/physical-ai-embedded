#include <zephyr/device.h>
#include <zephyr/devicetree.h>
#include <zephyr/drivers/uart.h>
#include <zephyr/irq.h>
#include <zephyr/kernel.h>
#include <zephyr/sys/util.h>

#include "control.h"

#define JOINT_UART DT_ALIAS(joint_uart)
BUILD_ASSERT(DT_NODE_HAS_STATUS(JOINT_UART, okay), "Check boards/<board>.overlay");
BUILD_ASSERT(DT_PROP(JOINT_UART, current_speed) == 115200, "Expected 115200 baud");
BUILD_ASSERT(CONFIG_SYS_CLOCK_TICKS_PER_SEC == 1000, "Expected 1 ms kernel ticks");
BUILD_ASSERT(!IS_ENABLED(CONFIG_SMP), "This lab assumes one core");

static const struct device *const port = DEVICE_DT_GET(JOINT_UART);

/* 두 대상 모두 단일 코어다. 주 스레드가 아래 세 값을 다룰 때만 IRQ를 잠근다. */
static struct joint axis;
static struct reply hold_event;
static volatile bool hold_pending;

/* UART와 입력 조립기는 주 스레드만 사용한다. */
static struct input_line rx;
static struct command incoming;
static bool complete;

static void advance_now(void)
{
    if (joint_advance(&axis, (uint64_t)k_uptime_get(), &hold_event)) {
        hold_pending = true;
    }
}

static void on_tick(struct k_timer *timer)
{
    ARG_UNUSED(timer);
    advance_now();
}

K_TIMER_DEFINE(control_timer, on_tick, NULL);

static void poll_input(void)
{
    unsigned char byte;
    if (!complete && uart_poll_in(port, &byte) == 0) {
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
        if (!complete && !hold_pending) {
            continue;
        }

        struct reply hold, response;
        bool received = complete;
        unsigned int key = irq_lock();
        /* 기한과 새 명령이 동시에 보이면 이전 명령의 HOLD를 먼저 보관한다. */
        advance_now();
        bool notify = hold_pending;
        if (notify) {
            hold = hold_event;
            hold_pending = false;
        }
        if (received) {
            response = joint_command(&axis, incoming);
            complete = false;
        }
        irq_unlock(key);

        if (notify) {
            send_reply(&hold);
        }
        if (received) {
            send_reply(&response);
        }
    }
}
