"""QEMU 없이 ROS 2 연결을 먼저 점검할 때 사용하는 표준 입출력 관절 모형."""
import os
import queue
import threading
import time

from .plant import Joint


def read_input(inbox):
    buffer = b""
    while True:
        chunk = os.read(0, 256)
        if not chunk:
            inbox.put(None)
            return
        buffer += chunk
        while b"\n" in buffer:
            line, buffer = buffer.split(b"\n", 1)
            inbox.put(line)


def main():
    inbox = queue.Queue()
    threading.Thread(target=read_input, args=(inbox,), daemon=True).start()
    joint, seq = Joint(), 0
    start = time.monotonic_ns()
    print("READY", flush=True)
    while True:
        wait = None
        if joint.deadline is not None:
            wait = max(0, (start + joint.deadline * 1_000_000 - time.monotonic_ns()) / 1e9)
        try:
            line = inbox.get(timeout=wait)
        except queue.Empty:
            line = b""
        now = (time.monotonic_ns() - start) // 1_000_000
        if joint.advance(now - joint.tick):
            print(f"S {seq} {joint.cmd} {joint.pos} {joint.tick} HOLD", flush=True)
        if line is None:
            break
        if line:
            try:
                command = int(line)
            except ValueError:
                print("E integer_mrad_expected", flush=True)
                continue
            joint.set_target(command)
            seq += 1
            mode = "OK" if joint.cmd == command else "LIMIT"
            print(f"S {seq} {joint.cmd} {joint.pos} {joint.tick} {mode}", flush=True)


if __name__ == "__main__":
    main()
