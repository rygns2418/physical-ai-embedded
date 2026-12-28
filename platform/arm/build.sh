#!/usr/bin/env bash
# Add the learned policy to a separate ARM64 initramfs. Leave the base one intact.
set -euo pipefail
cd "$(dirname -- "$0")/.."
source linux/env.sh
[[ -x "$KBUILD_DIR/usr/gen_init_cpio" ]] || die "First build the Linux kernel."
[[ -s arm/out/weights.h ]] || die "Run python3 -m arm.learn first."
"${CROSS_COMPILE}gcc" -std=c11 -Os -Wall -Wextra -Werror -static -s \
  -DENABLE_POLICY -Iarm -Iarm/out linux/init.c -lm -o arm/out/init
(cd arm/out && "$KBUILD_DIR/usr/gen_init_cpio" -t 0 "$HERE/root.list" > robot.cpio)
file arm/out/init
ls -l arm/out/robot.cpio
