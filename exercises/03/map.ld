MEMORY {
  CODE (rx) : ORIGIN = 0x00000000, LENGTH = 256K
  RAM (rwx) : ORIGIN = 0x20000000, LENGTH = 64K
}
stack_top = ORIGIN(RAM) + LENGTH(RAM);
SECTIONS {
  .vectors : { KEEP(*(.vectors)) } > CODE
  .text : { *(.text*) *(.rodata*) } > CODE
  .data : {
    . = ALIGN(4); data_start = .; *(.data*) . = ALIGN(4); data_end = .;
  } > RAM AT>CODE
  data_rom = LOADADDR(.data);
  .bss (NOLOAD) : {
    . = ALIGN(4); bss_start = .; *(.bss*) *(COMMON) . = ALIGN(4); bss_end = .;
  } > RAM
}
