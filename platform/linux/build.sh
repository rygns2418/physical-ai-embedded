#!/usr/bin/env bash
set -euo pipefail
source "$(dirname -- "$0")/env.sh"
export LC_ALL=C ARCH=arm64 CROSS_COMPILE

build_kernel() {
    [[ "$PROFILE" == tinyconfig || "$PROFILE" == defconfig ]] || die "PROFILE=tinyconfig or defconfig"
    [[ "$JOBS" =~ ^[1-9][0-9]*$ ]] || die "JOBS must be positive"
    [[ -f "$KERNEL_SRC/drivers/misc/Makefile" ]] || die "Set KERNEL_SRC to a dedicated Linux 6.12 source tree."
    KERNEL_SRC=$(cd -- "$KERNEL_SRC" && pwd -P)
    [[ ! "$KERNEL_SRC" =~ [[:space:]:] && ! "$OUT" =~ [[:space:]:] ]] || die "Use Linux paths without spaces or colons."
    local -a k=(make -C "$KERNEL_SRC" "O=$KBUILD_DIR")
    local v opt obj mk src rule
    v=$("${k[@]}" -s --no-print-directory kernelversion)
    [[ "$v" == 6.12 || "$v" == 6.12.* ]] || die "Expected Linux 6.12.x, found $v"
    mk="$KERNEL_SRC/drivers/misc/Makefile"
    src="$KERNEL_SRC/drivers/misc/book_limit.c"
    rule='obj-y += book_limit.o'
    # Never overwrite someone else's driver. Rebuilds of the same tree are idempotent.
    if [[ -e "$src" ]]; then
        cmp -s "$HERE/book_limit.c" "$src" || die "Conflicting driver at $src. Review the files before updating."
    else
        cp -- "$HERE/book_limit.c" "$src"
    fi
    if ! grep -Fqx "$rule" "$mk"; then
        printf '\n%s\n' "$rule" >> "$mk"
    fi
    "${k[@]}" "$PROFILE"
    "$KERNEL_SRC/scripts/config" --file "$KBUILD_DIR/.config" \
        -e PRINTK -e TTY -e ARM_AMBA -e SERIAL_AMBA_PL011 -e SERIAL_AMBA_PL011_CONSOLE \
        -e BINFMT_ELF -e BLK_DEV_INITRD -e OF -e SYSFS -e FUTEX -e POSIX_TIMERS \
        --set-str INITRAMFS_SOURCE "" --set-str LOCALVERSION "-book"
    case ${RT:-1} in
      1) "$KERNEL_SRC/scripts/config" --file "$KBUILD_DIR/.config" \
          -e EXPERT -d PREEMPT_NONE -d PREEMPT_VOLUNTARY -d PREEMPT \
          -e PREEMPT_RT -d HZ_250 -e HZ_1000 ;;
      0) : ;;
      *) die "Use RT=1 for the course kernel, RT=0 for a comparison build" ;;
    esac
    "${k[@]}" olddefconfig
    if [[ ${RT:-1} == 1 ]]; then
        for opt in PREEMPT_RT HZ_1000; do
            grep -qx "CONFIG_$opt=y" "$KBUILD_DIR/.config" || die "Kconfig disabled CONFIG_$opt"
        done
    fi
    for opt in PRINTK TTY SERIAL_AMBA_PL011 SERIAL_AMBA_PL011_CONSOLE BINFMT_ELF BLK_DEV_INITRD OF SYSFS; do
        grep -qx "CONFIG_${opt}=y" "$KBUILD_DIR/.config" || die "Kconfig disabled CONFIG_$opt"
    done
    "${k[@]}" -j"$JOBS" Image
    obj="$KBUILD_DIR/drivers/misc/book_limit.o"
    [[ -s "$IMAGE" && -s "$obj" && -x "$KBUILD_DIR/usr/gen_init_cpio" ]] || die "Incomplete kernel build."
}

build_root() {
    [[ -x "$KBUILD_DIR/usr/gen_init_cpio" ]] || die "Build the kernel first."
    "${CROSS_COMPILE}gcc" -std=c11 -Os -Wall -Wextra -Werror -static -s \
        "$HERE/init.c" -o "$OUT/init"
    (
        cd -- "$OUT"
        "$KBUILD_DIR/usr/gen_init_cpio" -t 0 "$HERE/root.list" > root.cpio
    )
}

build_dtb() {
    [[ -s "$IMAGE" && -s "$OUT/root.cpio" ]] || die "Build the kernel and initramfs first."
    # Use the same machine parameters for both DT generation and boot.
    (
        cd -- "$OUT"
        "$QEMU" -machine virt,acpi=off,dumpdtb=virt.dtb "${vm[@]}" -serial null "${linux_args[@]}"
        dtc -@ -I dts -O dtb -o limit.dtbo "$HERE/limit.dtso"
        fdtoverlay -i virt.dtb -o book.dtb limit.dtbo
        fdtget -t u book.dtb /book-axis book,limit-mrad
    )
}

mkdir -p -- "$OUT"
case "${1:-all}" in
    kernel) build_kernel ;;
    root) build_root ;;
    dtb) build_dtb ;;
    all) build_kernel; build_root; build_dtb ;;
    *) die "Usage: bash build.sh [all|kernel|root|dtb]" ;;
esac
