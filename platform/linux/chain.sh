#!/usr/bin/env bash
# ARM64 virt board for TF-A v2.12.0, with BL33 at 0x60000000.
# Run from a Linux filesystem. No write to an SD card or hardware flash.
set -euo pipefail
source "$(dirname -- "$0")/env.sh"
tfa="${TFA_SRC:-$HOME/src/arm-trusted-firmware}"
bl33="${UBOOT:-/usr/lib/u-boot/qemu_arm64/u-boot.bin}"
boot="$OUT/qemu_fw.bios"
mach="virt,secure=on,virtualization=on,gic-version=2,acpi=off"
params=(-cpu cortex-a57 -m 1024M -smp 1 -display none -monitor none -nic none -no-reboot)
mkdir -p "$OUT"

case "${1:-run}" in
  build)
    [[ -r "$bl33" && -f "$tfa/plat/qemu/qemu/platform.mk" ]] || die "Check UBOOT and TFA_SRC."
    make -C "$tfa" -j"$JOBS" PLAT=qemu ARCH=aarch64 CROSS_COMPILE="$CROSS_COMPILE" \
      DEBUG=1 LOG_LEVEL=40 BL33="$(realpath "$bl33")" all fip
    img="$tfa/build/qemu/debug"
    "$tfa/tools/fiptool/fiptool" info "$img/fip.bin"
    python3 - "$img" "$boot" <<'PY'
from pathlib import Path
from sys import argv
img, out = map(Path, argv[1:])
bl1, fip = [(img/name).read_bytes() for name in ("bl1.bin", "fip.bin")]
offset = 0x40000
if not 0 < len(bl1) <= offset or not 0 < len(fip) <= 0x4000000-offset:
    raise ValueError("Check BL1 and FIP placement")
data = bl1.ljust(offset, b"\0") + fip
out.write_bytes(data)
print("BL1 0x0, FIP 0x40000, total bytes", len(data))
PY
    ;;
  loader)
    exec "$QEMU" -machine "$mach" "${params[@]}" -bios "$boot" -serial mon:stdio ;;
  dtb)
    "$QEMU" -machine "$mach,dumpdtb=$OUT/secure-virt.dtb" "${params[@]}" -bios "$boot" -serial null
    dtc -@ -I dts -O dtb -o "$OUT/chain.dtbo" "$HERE/limit.dtso"
    fdtoverlay -i "$OUT/secure-virt.dtb" -o "$OUT/chain.dtb" "$OUT/chain.dtbo"
    fdtget -t u "$OUT/chain.dtb" /book-axis book,limit-mrad
    ;;
  run)
    for f in "$boot" "$OUT/chain.dtb" "$IMAGE" "$RAMDISK"; do
      [[ -s "$f" && "$f" != *,* ]] || die "Check $f. Run build, kernel, root and dtb first."
    done
    (( $(stat -c %s "$IMAGE") <= 96*1024*1024 )) || die "Kernel too large"
    (( $(stat -c %s "$RAMDISK") <= 16*1024*1024 )) || die "Initramfs too large"
    echo 'Press Enter to stop autoboot at the U-Boot prompt.' >&2
    echo 'setenv bootargs console=ttyAMA0,115200 rdinit=/init loglevel=7' >&2
    printf 'booti 0x42000000 0x48000000:0x%x ${fdtcontroladdr}\n' "$(stat -c %s "$RAMDISK")" >&2
    exec "$QEMU" -machine "$mach" "${params[@]}" -serial stdio -bios "$boot" -dtb "$OUT/chain.dtb" \
        -device "loader,file=$IMAGE,addr=0x42000000,force-raw=on" \
        -device "loader,file=$RAMDISK,addr=0x48000000,force-raw=on" ;;
  *) die "Usage: bash linux/chain.sh build|loader|dtb|run" ;;
esac
