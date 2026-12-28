/* Optional software-only target. Never flash this ELF to the STM32. */
#include "board.h"

#define DATA REG(0x4000c000u)
#define FLAGS REG(0x4000c018u)
void serial_init(void)
{
    REG(0x400fe104u) |= 1u;
    REG(0x4000c030u) = 0;
    REG(0x4000c024u) = 6;
    REG(0x4000c028u) = 50;
    REG(0x4000c02cu) = (3u << 5) | (1u << 4);
    REG(0x4000c030u) = 0x301u;
}
bool serial_read(uint8_t *byte)
{
    if (FLAGS & 16u) return false;
    *byte = (uint8_t)DATA;
    return true;
}
void serial_write(uint8_t byte)
{
    while (FLAGS & 32u) {}
    DATA = byte;
}
uint32_t timer_reload(void) { return 12500u - 1u; }
