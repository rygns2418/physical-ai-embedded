set -eu
arm-none-eabi-gcc -O2 -mcpu=cortex-m3 -mthumb -ffreestanding -c step.c -o step.o
arm-none-eabi-readelf -h step.o
arm-none-eabi-objdump -d step.o
