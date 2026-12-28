#include <zephyr/kernel.h>
#include <zephyr/drivers/gpio.h>
#include <zephyr/sys/printk.h>

static const struct gpio_dt_spec led = GPIO_DT_SPEC_GET(DT_ALIAS(led0), gpios);
static const struct gpio_dt_spec key = GPIO_DT_SPEC_GET(DT_ALIAS(sw0), gpios);

int main(void)
{
    if (!gpio_is_ready_dt(&led) || !gpio_is_ready_dt(&key)) {
        printk("GPIO unavailable\n");
        return 1;
    }
    if (gpio_pin_configure_dt(&led, GPIO_OUTPUT_INACTIVE) ||
        gpio_pin_configure_dt(&key, GPIO_INPUT)) {
        printk("GPIO configuration failed\n");
        return 1;
    }
    int previous = -1, stable = -1, count = 0;
    for (;;) {
        int value = gpio_pin_get_dt(&key);
        if (value < 0) { printk("read error %d\n", value); return 1; }
        if (value != previous) { previous = value; count = 1; }
        else if (count < 4) { ++count; }
        if (count == 4 && stable != value) {
            stable = value;
            if (gpio_pin_set_dt(&led, stable)) {
                printk("write error\n");
                return 1;
            }
            printk("button=%d led=%d\n", stable, stable);
        }
        k_msleep(5);
    }
}
