set -eu
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -Og -g -ffreestanding -fno-builtin -nostdlib -T map.ld start.c -o demo.elf
arm-none-eabi-objdump -h demo.elf
arm-none-eabi-objdump -s -j .vectors demo.elf
timeout 3s qemu-system-arm -M mps2-an385 -display none -monitor none -serial stdio -kernel demo.elf || test "$?" -eq 124
