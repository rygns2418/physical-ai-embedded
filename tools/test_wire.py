"""Linux integration check for the real --serial code path using a PTY.
Run from platform/. The only endpoint is a virtual LM3S. Never opens a USB device.
"""
import os
import pty
import select
import threading
import time
import subprocess
import sys
import tty
from pathlib import Path

ELF = Path("mcu/build-axis/zephyr/zephyr.elf")
if not ELF.is_file():
    raise SystemExit("Build axis_m3 first")


def trial(module, args, expect):
    master, slave = pty.openpty()
    tty.setraw(slave)
    port = os.ttyname(slave)
    ctrl = [sys.executable, "-u", *module, "--serial", port, *args]
    app = subprocess.Popen(ctrl, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    firmware = None
    stop = threading.Event()
    def deliver():
        # Keep QEMU off the PTY. Its stdio backend changes the line discipline.
        # The bridge waits for the wire time of each chunk before forwarding.
        inp, out = firmware.stdout.fileno(), firmware.stdin.fileno()
        while not stop.is_set():
            for source in select.select([master, inp], [], [], 0.1)[0]:
                data = os.read(source, 4096)
                if not data:
                    return
                time.sleep(len(data)*10/115200)
                os.write(out if source == master else master, data)

    try:
        seen = []
        for line in app.stdout:
            text = line.decode("utf8", errors="replace").strip()
            if "RESET" in text or "Reset the NUCLEO" in text:
                firmware = subprocess.Popen(["qemu-system-arm", "-M", "lm3s6965evb",
                    "-display", "none", "-serial", "stdio", "-monitor", "none",
                    "-kernel", str(ELF)], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
                relay = threading.Thread(target=deliver, daemon=True)
                relay.start()
            seen.append(text)
        code = app.wait(timeout=2)
        if firmware is None or code or not any(expect in line for line in seen):
            raise AssertionError((module, code, seen[-12:]))
        print("PTY", *module, *args, "OK", seen[-1], flush=True)
    finally:
        stop.set()
        if firmware is not None:
            relay.join(timeout=2)
        for proc in (app, firmware):
            if proc and proc.poll() is None:
                proc.terminate()
                try:
                    proc.wait(timeout=4)
                except subprocess.TimeoutExpired:
                    proc.kill()
                    proc.wait()
        os.close(master)
        os.close(slave)


trial(["mcu/tests/probe.py"], [], "probe OK")
trial(["mcu/tests/schedule.py"], ["--samples", "8", "--output", "arm/out/pty-timing.csv"], "dual axis")
trial(["-m", "arm.single"], ["--chain"], "15 ")
for mode in ("control", "edge"):
    trial(["-m","arm.demo"], ["--mode", mode, "--chain", "--name", "pty-"+mode],
          "ARM64_matches 108" if mode == "edge" else "samples 108")
