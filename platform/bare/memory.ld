/* The main hardware target is a NUCLEO-F103RB (STM32F103RB, boot from flash).
 * A separate virtual build supplies the LM3S memory definitions instead. */
MEMORY {
  CODE (rx) : ORIGIN = 0x08000000, LENGTH = 128K
  RAM (rwx) : ORIGIN = 0x20000000, LENGTH = 20K
}
INCLUDE sections.ld
