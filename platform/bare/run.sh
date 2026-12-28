#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname -- "$0")"
bash build.sh lm3s
timeout 2s qemu-system-arm -M lm3s6965evb -display none -monitor none \
  -serial stdio -kernel build-lm3s/boot.elf || test "$?" -eq 124
python3 ../mcu/tests/probe.py --elf build-lm3s/uart.elf
