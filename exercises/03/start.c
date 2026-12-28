/* Arm MPS2 AN385 in QEMU only. Freestanding Cortex-M3, no C library. */
typedef unsigned int u32;
extern u32 stack_top, data_rom, data_start, data_end, bss_start, bss_end;
static volatile u32 sequence = 41;
static volatile u32 ticks;
static void reset(void);
static void trap(void) { for (;;) {} }
__attribute__((section(".vectors"),used))
const u32 vectors[] = {(u32)&stack_top, (u32)reset, (u32)trap, (u32)trap};

static void put(char c) {
    volatile u32 *uart = (volatile u32 *)0x40004000u;
    while (uart[1] & 1u) {}
    uart[0] = (u32)c;
}
static void reset(void) {
    u32 *src = &data_rom;
    for (u32 *p = &data_start; p < &data_end; ++p) *p = *src++;
    for (u32 *p = &bss_start; p < &bss_end; ++p) *p = 0;
    volatile u32 *uart = (volatile u32 *)0x40004000u;
    uart[4] = 217;  /* BAUDDIV */
    uart[2] = 1;    /* TX enable */
    ticks++;
    sequence += ticks;
    for (const char *s="BOOT "; *s; ++s) put(*s);
    put('0' + sequence / 10);
    put('0' + sequence % 10);
    put('\n');
    while (1) __asm volatile("wfi");
}
