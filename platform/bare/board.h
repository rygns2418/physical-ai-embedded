#ifndef BOOK_BOARD_H
#define BOOK_BOARD_H

#include <stdint.h>
#include <stdbool.h>
#define REG(address) (*(volatile uint32_t *)(uintptr_t)(address))

void serial_init(void);
bool serial_read(uint8_t *byte);
void serial_write(uint8_t byte);
uint32_t timer_reload(void);
#endif
