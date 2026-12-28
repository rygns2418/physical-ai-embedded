#!/usr/bin/env bash
set -eu
cd "$(dirname -- "$0")"
mkdir -p build-arm
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -std=c11 -Os -g \
  -ffreestanding -fno-builtin -ffunction-sections -fdata-sections \
  -I../mcu/src -T memory.ld -nostdlib -Wl,--gc-sections,-Map=build-arm/axis.map \
  boot.c ../mcu/src/control.c -lgcc -o build-arm/axis.elf
arm-none-eabi-size build-arm/axis.elf
arm-none-eabi-objdump -h build-arm/axis.elf | grep -E 'vectors|\.text|\.data|\.bss'
timeout 2s qemu-system-arm -M mps2-an385 -display none -monitor none \
  -serial stdio -kernel build-arm/axis.elf || test "$?" -eq 124
