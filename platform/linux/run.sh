#!/usr/bin/env bash
set -euo pipefail
source "$(dirname -- "$0")/env.sh"
dtb=${DTB:-"$OUT/book.dtb"}
for file in "$IMAGE" "$OUT/root.cpio" "$dtb"; do
    [[ -s "$file" ]] || die "Missing $file. Run bash build.sh first."
done
exec "$QEMU" -machine virt,acpi=off "${vm[@]}" -serial stdio "${linux_args[@]}" -dtb "$dtb"
