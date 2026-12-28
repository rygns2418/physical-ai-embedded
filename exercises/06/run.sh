set -eu
rom=/usr/lib/u-boot/qemu_arm64/u-boot.bin
test -r "$rom"
qemu-system-aarch64 -machine virt -cpu cortex-a57 -m 128M \
  -nographic -monitor none -nic none -bios "$rom"
