#!/usr/bin/env bash
# Optional interactive boot. Press Enter during the U-Boot countdown.
set -euo pipefail
source "$(dirname -- "$0")/env.sh"
rom=${UBOOT:-/usr/lib/u-boot/qemu_arm64/u-boot.bin}
dtb=${DTB:-"$OUT/book.dtb"}
root="$OUT/root.cpio"
for f in "$rom" "$IMAGE" "$root" "$dtb"; do
    [[ -s "$f" && "$f" != *,* ]] || die "Check file and path (no commas): $f"
done
(( $(stat -c %s "$IMAGE") <= 96*1024*1024 )) || die "Image exceeds reserved space."
(( $(stat -c %s "$root") <= 16*1024*1024 )) || die "initramfs exceeds reserved space."
(( $(stat -c %s "$dtb") <= 2*1024*1024 )) || die "DTB too large."
echo 'Press Enter during countdown. At the U-Boot prompt type:'
echo 'setenv bootargs console=ttyAMA0,115200 rdinit=/init loglevel=7'
printf 'booti 0x42000000 0x48000000:0x%x 0x49000000\n' "$(stat -c %s "$root")"
exec "$QEMU" -machine virt,acpi=off "${vm[@]}" -serial mon:stdio -bios "$rom" \
    -device "loader,file=$IMAGE,addr=0x42000000,force-raw=on" \
    -device "loader,file=$root,addr=0x48000000,force-raw=on" \
    -device "loader,file=$dtb,addr=0x49000000,force-raw=on"
