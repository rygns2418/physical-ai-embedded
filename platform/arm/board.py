"""QEMU adapter. One ARM64 server, two independent Cortex-M3 axis controllers."""
from pathlib import Path
import time
from .control import PERIOD, TRAVEL
from .learn import predictor, expand
from run import Bench, ROOT, check


class Boards(Bench):
    axes = ("MCU1", "MCU2")

    def __init__(self, log, elf, edge, model):
        super().__init__(None, log)
        self.elf = Path(elf).resolve()
        self.edge = edge
        self.local = predictor(expand(model)) if edge else None
        self.frame = 0
        self.deadline = None
        self.parity = 0
        self.late = 0

    def boot(self):
        check(self.elf.is_file(), "Build the axis_m3 ELF or pass --elf first")
        args = ["bash", "linux/run.sh"]
        if self.edge:
            disk = ROOT/"arm/out/robot.cpio"
            check(disk.is_file(), "Run bash arm/build.sh first")
            args = ["env", f"BOOK_RAMDISK={disk}", *args]
        self.spawn("AP", args)
        for name in self.axes:
            self.spawn(name, ["qemu-system-arm", "-M", "lm3s6965evb", "-cpu", "cortex-m3",
                              "-display", "none", "-monitor", "none", "-serial", "stdio",
                              "-kernel", str(self.elf)])
        waiting = {"AP", *self.axes}
        deadline = time.monotonic() + 60
        while waiting:
            who, line = self.receive(deadline-time.monotonic())
            if who == "AP" and line.startswith("READY AP"):
                check(line == f"READY AP {TRAVEL}", "Use the original ±800 mrad DTB")
                waiting.discard(who)
            elif who in self.axes and line == "READY MCU":
                waiting.discard(who)
            check(time.monotonic() < deadline, "Check boot and console paths")

    def infer(self, xy, last):
        # The ARM64 guest, not the host comparator, supplies the actions.
        x, y = (round(v*1000) for v in xy)
        seq = self.frame+1
        line = f"G {seq} {x} {y} {last[0]} {last[1]}"
        self.record("host", line)
        self.send("AP", line)
        src, line = self.receive()
        f = line.split()
        check(src == "AP" and f[:2] == ["A", str(seq)] and len(f) == 4,
              f"Expected policy reply, got {line}")
        cmd = tuple(map(int, f[2:]))
        expected = self.local((x/1000., y/1000.), last)
        check(cmd == expected, f"Rebuild robot.cpio with the current model: {cmd} vs {expected}")
        self.parity += 1
        return cmd

    def exchange(self, cmd):
        # The multiplexing table belongs to the host. Each servo sees increasing,
        # but not necessarily consecutive, sequence numbers on its own UART.
        self.frame += 1
        if self.deadline is not None:
            slack = self.deadline-time.monotonic()
            if slack < 0:
                self.late += 1
            time.sleep(max(0, slack))
        self.deadline = time.monotonic() + PERIOD / 1000.
        pending = {}
        for name, value in zip(self.axes, cmd):
            self.issue(value)
            pending[self.seq] = (name, value)
        positions = {}
        while pending:
            src, line = self.receive()
            f = line.split()
            check(len(f) >= 2 and f[-1] != "HOLD", f"Unexpected event: {line}")
            if src == "AP" and f[0] == "C":
                name, target = pending[int(f[1])]
                check(int(f[2]) == target, "Linux changed the command")
                self.send(name, line)
            elif src in self.axes and f[0] == "S":
                check(pending[int(f[1])][0] == src, "Wrong UART")
                self.send("AP", line)
            elif src == "AP" and f[:2] == ["R", "S"]:
                name, target = pending.pop(int(f[2]))
                check(f[-1] == "OK" and int(f[3]) == target, f"Invalid state: {line}")
                positions[name] = int(f[4])
            else:
                raise RuntimeError(f"Unexpected UART frame from {src}: {line}")
        return tuple(positions[k] for k in self.axes)
