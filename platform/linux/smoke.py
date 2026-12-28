"""Exercise the real VM through the same stdin/stdout pipes used by the host."""
import os
from pathlib import Path
import selectors
import subprocess
import time


def run():
    path = Path(__file__).resolve().parent
    limit = int(os.getenv("EXPECT_LIMIT", "800"))
    assert 1 <= limit <= 10000
    vm = subprocess.Popen(["bash", str(path / "run.sh")],
                          stdin=subprocess.PIPE, stdout=subprocess.PIPE, bufsize=0)
    pending = bytearray()
    selector = selectors.DefaultSelector()
    selector.register(vm.stdout, selectors.EVENT_READ)

    def line(deadline):
        while b"\n" not in pending:
            left = deadline - time.monotonic()
            if left <= 0 or not selector.select(left):
                raise TimeoutError(f"serial timeout, last bytes {pending[-120:]!r}")
            data = os.read(vm.stdout.fileno(), 4096)
            if not data:
                raise RuntimeError(f"VM exited before next line (status {vm.poll()})")
            pending.extend(data)
        end = pending.index(10) + 1
        raw = bytes(pending[:end])
        del pending[:end]
        return raw

    try:
        deadline = time.monotonic() + 90
        seen_probe = False
        while True:
            raw = line(deadline)
            if f"probe limit_mrad={limit}".encode() in raw:
                seen_probe = True
                print(raw.decode().rstrip())
            if raw.startswith(b"READY AP "):
                assert raw == f"READY AP {limit}\n".encode(), raw
                assert seen_probe, "Missing kernel probe log"
                print(raw.decode(), end="")
                break
            if b"panic" in raw or b"limit_mrad:" in raw:
                raise RuntimeError(raw.decode(errors="replace"))

        def check(sent, expected):
            vm.stdin.write(sent)
            raw = line(time.monotonic() + 5)
            assert raw == (expected + "\n").encode(), (sent, raw, expected)
            print(raw.decode(), end="")

        check(b"P 1 0\n", "C 1 0")
        check(b"P 2 10000\n", f"C 2 {limit}")
        check(b"P 2147483647 -10000\n", f"C 2147483647 {-limit}")
        check(f"P 3 {-limit}\n".encode(), f"C 3 {-limit}")
        for mode in ("OK", "LIMIT", "HOLD"):
            frame = f"S 3 -42 10 35 {mode}"
            check((frame + "\n").encode(), "R " + frame)
        check(b"E 3 STALE\n", "R E 3 STALE")
        check(b"E 0 FORMAT\n", "R E 0 FORMAT")
        # Each bad line must be ignored. A following valid line acts as a fence.
        for bad in (b"READY MCU", b"P 0 2", b"P 2147483648 2", b"P 7 10001",
                    b"P 4 -10001", b"P 4 1 extra", b"S 1 2 3 4 BAD", b"E 3 OTHER",
                    b"P 4 1\0", b"x" * 128 + b"P 99 1"):
            check(bad + b"\nP 8 1\n", "C 8 1")
        print("PASS: probe, LF framing, bounds, relay and recovery")
    finally:
        selector.close()
        if vm.poll() is None:
            vm.terminate()
            try:
                vm.wait(timeout=3)
            except subprocess.TimeoutExpired:
                vm.kill()
                vm.wait()
        vm.stdin.close()
        vm.stdout.close()


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Use python3 without -O to run assertions.")
    run()
