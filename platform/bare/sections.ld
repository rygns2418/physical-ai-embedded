ENTRY(reset)
stack_top = ORIGIN(RAM) + LENGTH(RAM);
SECTIONS {
  .vectors : { KEEP(*(.vectors)) } > CODE
  .text : { *(.text*) *(.rodata*) . = ALIGN(4); } > CODE
  .ARM.exidx : { *(.ARM.exidx*) } > CODE
  .data : {
    . = ALIGN(4); data_start = .; *(.data*) . = ALIGN(4); data_end = .;
  } > RAM AT>CODE
  data_rom = LOADADDR(.data);
  .bss (NOLOAD) : {
    . = ALIGN(4); bss_start = .; *(.bss*) *(COMMON) . = ALIGN(4); bss_end = .;
  } > RAM
  ASSERT(bss_end + 2048 <= stack_top, "less than 2 KiB left for the stack")
}
