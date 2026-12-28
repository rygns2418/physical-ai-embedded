"""One ARM64 AP and one dual-axis Zephyr MCU share a request/response path."""
from pathlib import Path
import time
from .control import PERIOD, TRAVEL
from .learn import predictor, expand
from run import Bench, ROOT, check


class Boards(Bench):
    def __init__(self, log, elf, edge, model, wire=None, chain=False):
        super().__init__(None, log)
        self.elf = Path(elf).resolve()
        self.wire = wire
        self.chain = chain
        self.edge = edge
        self.local = predictor(expand(model)) if edge else None
        self.frame = 0
        self.deadline = None
        self.parity = 0
        self.late = 0
        self.observe = None

    def boot(self):
        disk = ROOT/"arm/out/robot.cpio" if self.edge else None
        if self.edge:
            check(disk.is_file(), "Run bash arm/build.sh first")
        self.start_linux(disk, self.chain)
        self.start_mcu(self.wire, self.elf)
        waiting = {"AP", "MCU"}
        deadline = time.monotonic() + 60
        while waiting:
            who, line = self.receive(deadline-time.monotonic())
            if who == "AP" and line.startswith("READY AP"):
                check(line == f"READY AP {TRAVEL}", "Use the original ±800 mrad DTB")
                waiting.discard(who)
            elif who == "MCU" and line == "READY MCU":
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

    def sample_joints(self):
        """Get a single MCU timestamp for the two positions without issuing a command."""
        self.record("TX", "J")
        self.send("MCU", "J")
        src, answer = self.receive()
        f = answer.split()
        check(src == "MCU" and len(f) == 4 and f[0] == "J", f"Expected J ms joint1 joint2, got {answer}")
        tick, a, b = map(int, f[1:])
        check(0 <= tick < 2**32 and max(abs(a),abs(b)) <= TRAVEL, "Invalid joint sample")
        return tick, a, b

    def exchange(self, cmd):
        # Serialize the two commands. There is only one outstanding request,
        # and globally increasing sequence numbers identify the two replies.
        self.frame += 1
        if self.deadline is not None:
            slack = self.deadline-time.monotonic()
            if slack < 0:
                self.late += 1
            time.sleep(max(0, slack))
        self.deadline = time.monotonic() + PERIOD / 1000.
        if self.observe is not None:
            self.observe(self)  # one atomic read before either axis receives the new target
        pos = []
        for axis, target in zip(("C", "D"), cmd, strict=True):
            self.issue(target)
            src, line = self.receive()
            check(src == "AP" and line == f"C {self.seq} {target}", f"Expected limited target, got {line}")
            wire = axis + line[1:]
            self.record("TX", wire)
            self.send("MCU", wire)
            src, answer = self.receive()
            f = answer.split()
            check(src == "MCU" and len(f) == 6 and f[:3] == ["S", str(self.seq), str(target)]
                  and f[-1] == "OK", f"Expected axis {axis}, got {answer}")
            self.send("AP", answer)
            src, returned = self.receive()
            check(src == "AP" and returned == "R "+answer, f"Unexpected AP reply {returned}")
            pos.append(int(f[3]))
        return tuple(pos)
