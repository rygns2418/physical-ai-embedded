"""Drive the same U-Boot prompt a student uses and check the handoff to Linux."""
from pathlib import Path
import os
import select
import subprocess as sp
import time

HERE = Path(__file__).resolve().parent


def through_loader(p, ramdisk, record):
    """Consume only the firmware console. The caller reads Linux on stdout."""
    command = f"booti 0x42000000 0x48000000:0x{ramdisk.stat().st_size:x} " + "${fdtcontroladdr}"
    for marker, reply in [(b"Hit any key", b"\n"), (b"=>", (
            "setenv bootargs console=ttyAMA0,115200 rdinit=/init loglevel=7\n"+command+"\n").encode())]:
        started = time.monotonic()
        while marker not in record:
            if time.monotonic() - started > 30:
                raise TimeoutError(f"Waiting for {marker}")
            if not select.select([p.stdout], [], [], .2)[0]:
                continue
            chunk = os.read(p.stdout.fileno(), 4096)
            if not chunk:
                raise EOFError("Stopped in firmware")
            record.extend(chunk)
        p.stdin.write(reply)
        p.stdin.flush()


def verify():
    out = Path(os.environ.get("OUT", HERE/"out")).resolve()
    ramdisk = Path(os.environ.get("BOOK_RAMDISK", out/"root.cpio"))
    stream = bytearray()
    p = sp.Popen(["bash", str(HERE/"chain.sh"), "run"], stdout=sp.PIPE, stdin=sp.PIPE)

    def expect(marker, timeout=18):
        start = time.monotonic()
        while marker.encode() not in stream:
            if time.monotonic()-start > timeout:
                raise TimeoutError(f"Waiting for {marker}")
            if not select.select([p.stdout], [], [], .2)[0]:
                continue
            chunk = os.read(p.stdout.fileno(), 4096)
            if not chunk:
                raise EOFError("Stopped before "+marker)
            stream.extend(chunk)

    def send(line):
        p.stdin.write((line+"\n").encode())
        p.stdin.flush()

    try:
        through_loader(p, ramdisk, stream)
        expect("READY AP 800")
        send("P 1 900")
        expect("C 1 800")
        text = stream.decode(errors="replace")
        prev = -1
        for name in ["BL1:", "BL2:", "BL31:", "U-Boot 20", "Starting kernel", "Linux version", "READY AP 800", "C 1 800"]:
            pos = text.find(name, prev+1)
            if pos < 0:
                raise RuntimeError(f"Missing boot stage {name}")
            prev = pos
            print(name)
    finally:
        log = out/"chain.log"
        log.write_bytes(stream)
        print(log)
        p.terminate()
        try:
            p.wait(timeout=3)
        except sp.TimeoutExpired:
            p.kill()
            p.wait()


if __name__ == "__main__":
    verify()
