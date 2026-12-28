#include <zephyr/kernel.h>
#include <zephyr/sys/printk.h>

#define DEPTH 4
#define TOTAL 12
K_MSGQ_DEFINE(samples, sizeof(unsigned int), DEPTH, 4);
K_SEM_DEFINE(done, 0, 1);
static unsigned int number, rejected;

static void on_tick(struct k_timer *timer)
{
    unsigned int item = ++number;
    if (k_msgq_put(&samples, &item, K_NO_WAIT) != 0) { ++rejected; }
    if (item == TOTAL) {
        k_timer_stop(timer);
        k_sem_give(&done);
    }
}
K_TIMER_DEFINE(source, on_tick, NULL);

int main(void)
{
    unsigned int item, received = 0;
    k_timer_start(&source, K_MSEC(1), K_MSEC(1));
    if (k_sem_take(&done, K_SECONDS(1)) != 0) {
        printk("timer timeout\n");
        return 1;
    }
    while (k_msgq_get(&samples, &item, K_NO_WAIT) == 0) {
        printk("seq=%u\n", item);
        ++received;
    }
    printk("sent=%u kept=%u dropped=%u\n", number, received, rejected);
    return 0;
}
