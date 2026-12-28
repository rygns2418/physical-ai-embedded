#!/usr/bin/env bash
# Shared by build.sh and run.sh. The DTB has to match the running VM.
HERE=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
OUT=${OUT:-"$HERE/out"}
OUT=$(realpath -m -- "$OUT")
KERNEL_SRC=${KERNEL_SRC:-"$HOME/src/linux-6.12"}
CROSS_COMPILE=${CROSS_COMPILE:-aarch64-linux-gnu-}
QEMU=${QEMU:-qemu-system-aarch64}
JOBS=${JOBS:-4}
PROFILE=${PROFILE:-tinyconfig}
KBUILD_DIR="$OUT/kernel"
IMAGE="$KBUILD_DIR/arch/arm64/boot/Image"
vm=(-cpu cortex-a57 -m 256M -smp 1 -display none -monitor none -nic none -no-reboot)
RAMDISK=${BOOK_RAMDISK:-"$OUT/root.cpio"}
linux_args=(-kernel "$IMAGE" -initrd "$RAMDISK"
            -append "console=ttyAMA0,115200 rdinit=/init loglevel=7")
die() { printf '%s\n' "$*" >&2; exit 1; }
