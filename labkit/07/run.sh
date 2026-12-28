set -eu
python3 init.py
timeout 45s qemu-system-aarch64 -M virt -cpu cortex-a57 -m 512M \
  -nographic -monitor none -nic none -no-reboot \
  -kernel vmlinuz-virt -initrd root.gz \
  -append "console=ttyAMA0 rdinit=/init quiet"
