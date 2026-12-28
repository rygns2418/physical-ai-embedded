#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname -- "$0")"
case "${1:-f103}" in
  f103) board=f103; script=memory.ld ;;
  lm3s) board=lm3s; script=lm3s.ld ;;
  *) echo 'Use bash bare/build.sh f103 or bash bare/build.sh lm3s' >&2; exit 2 ;;
esac
mkdir -p "build-$board"
for exercise in boot uart; do
  opt=()
  if [[ $exercise == uart ]]; then opt=(-DLIVE_UART); fi
  out="build-$board/$exercise"
  arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -std=c11 -Os -g -Wall -Wextra -Werror \
    -ffreestanding -fno-builtin -ffunction-sections -fdata-sections "${opt[@]}" \
    -I../mcu/src -T "$script" -nostdlib -Wl,--gc-sections,-Map="$out.map" \
    boot.c "$board.c" ../mcu/src/control.c -lgcc -o "$out.elf"
  arm-none-eabi-size "$out.elf"
  arm-none-eabi-objdump -h "$out.elf" | grep -E 'vectors|\.text|\.data|\.bss'
done
