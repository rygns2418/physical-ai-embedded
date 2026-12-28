"""Connect the ARM64 console to a NUCLEO or an optional virtual MCU."""
import argparse
import os
import csv
import queue
import subprocess
import sys
import threading
import time
from pathlib import Path

from policy.model import load, predict

ROOT = Path(__file__).resolve().parent


def check(value, reason):
    if not value:
        raise RuntimeError(reason)


class Bench:
    def __init__(self, args, log):
        self.args, self.log = args, log
        self.events = queue.Queue()
        self.ports = {}
        self.children = []
        self.serial = None
        self.start = time.monotonic()
        self.seq = 0
        self.stopped = False
        self.rows = csv.writer(log)
        self.rows.writerow(["host_ms", "from", "line"])

    def watch(self, name, stream, uart=False):
        def read():
            try:
                while not self.stopped:
                    raw = stream.readline()
                    if not raw:
                        if uart:
                            continue
                        break
                    self.events.put((name, raw.decode("ascii", "replace").strip()))
            except (OSError, TypeError):
                if not self.stopped:
                    raise
            finally:
                self.events.put((name, None))
        threading.Thread(target=read, daemon=True).start()

    def spawn(self, name, cmd):
        child = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE, cwd=ROOT)
        self.children.append(child)
        self.ports[name] = child.stdin
        self.watch(name, child.stdout)

    def start_linux(self, disk=None, chain=False):
        env = os.environ.copy()
        if disk is not None:
            env["BOOK_RAMDISK"] = str(disk)
        if chain:
            from linux.chain_test import through_loader
            child = subprocess.Popen(["bash", "linux/chain.sh", "run"], env=env,
                                     stdin=subprocess.PIPE, stdout=subprocess.PIPE, cwd=ROOT)
            self.children.append(child)
            image = Path(env.get("BOOK_RAMDISK", Path(env.get("OUT", ROOT/"linux/out"))/"root.cpio"))
            boot = bytearray()
            through_loader(child, image, boot)
            for line in boot.decode("ascii", "replace").splitlines():
                if line.startswith(("NOTICE:", "U-Boot 20", "DRAM:")):
                    self.record("firmware", line.strip())
            self.ports["AP"] = child.stdin
            self.watch("AP", child.stdout)
        else:
            args = ["bash", "linux/run.sh"]
            self.spawn("AP", ["env", f"BOOK_RAMDISK={disk}", *args] if disk is not None else args)

    def start_mcu(self, wire, elf):
        if wire:
            import serial
            self.serial = serial.Serial(wire, 115200, timeout=1, write_timeout=2, exclusive=True)
            self.serial.reset_input_buffer()
            self.ports["MCU"] = self.serial
            self.watch("MCU", self.serial, uart=True)
            print("Reset the NUCLEO once now. Waiting for READY MCU.", file=sys.stderr)
        else:
            elf = Path(elf).resolve()
            check(elf.is_file(), "Build the Zephyr ELF first or pass --elf PATH")
            self.spawn("MCU", ["qemu-system-arm", "-M", "lm3s6965evb", "-cpu", "cortex-m3",
                               "-display", "none", "-monitor", "none", "-serial", "stdio",
                               "-kernel", str(elf)])

    def record(self, origin, line):
        self.rows.writerow([f"{(time.monotonic()-self.start)*1000:.3f}", origin, line])
        self.log.flush()

    def send(self, name, line):
        stream = self.ports[name]
        stream.write((line + "\n").encode("ascii"))
        stream.flush()

    def receive(self, timeout=3):
        try:
            src, line = self.events.get(timeout=max(0.001, timeout))
        except queue.Empty as e:
            raise RuntimeError("UART timeout. Check the last source in the CSV trace.") from e
        if src != "stdin":
            check(line is not None, f"{src} closed the UART. Check stderr and build paths.")
        self.record(src, line)
        return src, line

    def boot(self):
        self.start_linux(chain=getattr(self.args, "chain", False))
        self.start_mcu(self.args.serial, self.args.elf)
        waiting = {"AP", "MCU"}
        deadline = time.monotonic() + 60
        while waiting:
            check(time.monotonic() < deadline, f"Missing READY from {waiting}")
            source, line = self.receive(deadline - time.monotonic())
            if source == "AP" and line.startswith("READY AP "):
                self.limit = int(line.split()[2])
                waiting.discard("AP")
            if source == "MCU" and line == "READY MCU":
                waiting.discard("MCU")

    def issue(self, goal, duplicate=False):
        check(-10000 <= goal <= 10000, "Target outside the protocol range")
        if not duplicate:
            self.seq += 1
        cmd = f"P {self.seq} {goal}"
        self.record("host", cmd)
        self.send("AP", cmd)

    def result(self, timeout=3):
        deadline = time.monotonic() + timeout
        while time.monotonic() < deadline:
            src, line = self.receive(deadline - time.monotonic())
            if src == "AP" and line.startswith("C "):
                self.send("MCU", line)
            elif src == "MCU" and line.startswith(("S ", "E ")):
                self.send("AP", line)
            elif src == "AP" and line.startswith(("R S ", "R E ")):
                return line[2:]
            elif src == "stdin":
                if line is None:
                    return None
                self.issue(int(line))
        raise RuntimeError("No response from the complete path within timeout")

    def interactive(self):
        self.watch("stdin", sys.stdin.buffer)
        print("READY", flush=True)
        while True:
            line = self.result(86400)
            if line is None:
                return
            print(line, flush=True)

    def close(self):
        self.stopped = True
        for p in self.children:
            if p.poll() is None:
                p.terminate()
        for p in self.children:
            try:
                p.wait(timeout=3)
            except subprocess.TimeoutExpired:
                p.kill()
                p.wait()
        if self.serial:
            self.serial.cancel_read()
            self.serial.close()


def test(b, model):
    def state(line, mode="OK"):
        fields = line.split()
        check(len(fields) == 6 and fields[0] == "S" and fields[5] == mode, line)
        seq, applied, pos, tick = map(int, fields[1:5])
        check(seq == b.seq and abs(pos) <= 1000, line)
        return applied, pos, tick

    print(f"READY AP {b.limit} + MCU")
    check(0 < b.limit <= 1000, "Use a DT limit between 1 and 1000 mrad")
    b.issue(1200)
    applied, pos, tick = state(b.result())
    check(applied == b.limit, "DT limit did not reach the MCU")
    b.issue(-500, duplicate=True)
    check(b.result() == "E 1 STALE", "Duplicate command accepted")
    # 중복 명령이 만료 시간을 연장해서도 안 된다.
    held, pos, end = state(b.result(), "HOLD")
    check(held == pos and end - tick == 150, f"Unexpected hold {held} {pos} {end-tick}")
    print(f"DT {applied}, duplicate STALE, HOLD after {end-tick} MCU ms at {pos} mrad")
    delays = []
    for goal in [0, 600, -600, 0]:
        for _ in range(16):
            begin = time.monotonic()
            target = predict(model, goal, pos)
            b.issue(target)
            applied, pos, _ = state(b.result())
            check(applied == max(-b.limit, min(b.limit, target)), "Unexpected applied target")
            dt = time.monotonic() - begin
            delays.append(dt * 1000)
            time.sleep(max(0, 0.04 - dt))
        expected = max(-b.limit, min(b.limit, goal))
        check(abs(pos-expected) <= 8, f"Position not settled. goal={goal} pos={pos}")
        print(f"goal={goal} pos={pos} expected={expected} mrad")
    print(f"host round trip max={max(delays):.2f} ms over40ms={sum(t>40 for t in delays)}/64")
    print("SYSTEM PASS")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--stdio", action="store_true", help="line-oriented input for the ROS bridge")
    parser.add_argument("--elf", default=str(ROOT / "mcu/build-qemu/zephyr/zephyr.elf"))
    parser.add_argument("--serial", help="Zephyr UART on the prepared teaching board only")
    parser.add_argument("--model", default="policy.json")
    parser.add_argument("--trace", default="trace.csv")
    args = parser.parse_args()
    model = None if args.stdio else load(args.model)
    with open(args.trace, "w", newline="", encoding="utf-8") as log:
        bench = Bench(args, log)
        try:
            bench.boot()
            if args.stdio:
                bench.interactive()
            else:
                test(bench, model)
        finally:
            bench.close()


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        pass
