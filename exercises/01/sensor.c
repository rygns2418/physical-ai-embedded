#include <stdio.h>
#include <stddef.h>
struct sample { int measured_us, applied_us, count; };
int main(void)
{
    const struct sample samples[] = {
        {1000, 1350, 270}, {2000, 2500, 286}, {3000, 3620, 298}
    };
    const int limit_us = 500;
    for (size_t i = 0; i < sizeof samples / sizeof samples[0]; ++i) {
        const struct sample s = samples[i];
        int age = s.applied_us - s.measured_us;
        int error_tenths = 300 - s.count;
        const char *state = age >= 0 && age <= limit_us ? "ok" : "stale";
        printf("%d %+d %s\n", age, error_tenths, state);
    }
    return 0;
}
