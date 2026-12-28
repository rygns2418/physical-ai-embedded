/* NUCLEO-F103RB. HSI 8 MHz, AHB and APB1 undivided after hardware reset.
 * PA2 = USART2_TX, PA3 = USART2_RX. No remapping. See ST RM0008. */
#include "board.h"

#define APB2ENR    REG(0x40021018u)
#define APB1ENR    REG(0x4002101cu)
#define GPIOA_CRL  REG(0x40010800u)
#define USART2_SR  REG(0x40004400u)
#define USART2_DR  REG(0x40004404u)
#define USART2_BRR REG(0x40004408u)
#define USART2_CR1 REG(0x4000440cu)
#define HSI_HZ     8000000u

void serial_init(void)
{
    APB2ENR |= 1u << 2;  /* IOPAEN */
    APB1ENR |= 1u << 17; /* USART2EN */
    (void)APB2ENR;
    (void)APB1ENR;
    /* PA2: alternate function push-pull 2 MHz, PA3: floating input. */
    GPIOA_CRL = (GPIOA_CRL & ~(0xffu << 8)) | (0x4au << 8);
    USART2_BRR = (HSI_HZ + 57600u) / 115200u;
    USART2_CR1 = (1u << 13) | (1u << 3) | (1u << 2);
}

bool serial_read(uint8_t *byte)
{
    uint32_t status = USART2_SR;
    if (!(status & 0x2fu)) return false;
    uint8_t data = (uint8_t)USART2_DR; /* SR then DR clears the error flags */
    *byte = (status & 15u) ? 0 : data; /* invalidate an incomplete line */
    return true;
}

void serial_write(uint8_t byte)
{
    while (!(USART2_SR & (1u << 7))) {}
    USART2_DR = byte;
}

uint32_t timer_reload(void) { return HSI_HZ / 1000u - 1u; }
