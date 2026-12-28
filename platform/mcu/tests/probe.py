"""Linux용 단독 연결 시험. Python 표준 라이브러리만 사용한다."""
import argparse
import os
import select
import subprocess
import termios
import time
import tty
from contextlib import contextmanager


@contextmanager
def connect(options):
    if options.serial:
        fd = os.open(options.serial, os.O_RDWR | os.O_NOCTTY)
        try:
            saved = termios.tcgetattr(fd)
            try:
                tty.setraw(fd, termios.TCSANOW)
                config = termios.tcgetattr(fd)
                config[2] = termios.CS8 | termios.CREAD | termios.CLOCAL
                config[4] = config[5] = termios.B115200
                termios.tcsetattr(fd, termios.TCSANOW, config)
                termios.tcflush(fd, termios.TCIFLUSH)
                print("시험 보드의 RESET 버튼을 한 번 누르세요. 30초간 기다립니다.", flush=True)
                yield fd, fd
            finally:
                termios.tcsetattr(fd, termios.TCSANOW, saved)
        finally:
            os.close(fd)
    else:
        # QEMU의 진단 메시지는 stderr에 둔다. stdout은 가상 UART 전용이다.
        args = ["qemu-system-arm", "-machine", "lm3s6965evb", "-cpu", "cortex-m3",
                "-display", "none", "-monitor", "none", "-serial", "stdio",
                "-kernel", options.elf]
        with subprocess.Popen(args, stdin=subprocess.PIPE, stdout=subprocess.PIPE) as proc:
            try:
                yield proc.stdout.fileno(), proc.stdin.fileno()
            finally:
                proc.terminate()
                try:
                    proc.wait(timeout=2)
                except subprocess.TimeoutExpired:
                    proc.kill()


def read_line(fd, timeout=2.0):
    data = bytearray()
    deadline = time.monotonic() + timeout
    while len(data) < 80:
        left = deadline - time.monotonic()
        if left <= 0 or not select.select([fd], [], [], left)[0]:
            raise TimeoutError(f"UART 입력 대기 초과, 수신 중이던 값 {data!r}")
        byte = os.read(fd, 1)
        if not byte:
            raise EOFError("UART 연결이 닫혔다")
        if byte == b"\n":
            return data.decode("ascii")
        data.extend(byte)
    raise ValueError("응답이 지나치게 길다")


def probe(rx, tx):
    def request(text):
        print("TX", text)
        payload = (text + "\n").encode("ascii")
        start = time.monotonic_ns()
        while payload:
            payload = payload[os.write(tx, payload):]
        line = read_line(rx)
        elapsed = time.monotonic_ns() - start
        print("RX", line)
        print(f"host_rtt_us={elapsed // 1000}")
        return line

    def status(line, seq, target, pos, mode):
        fields = line.split(" ")
        assert len(fields) == 6, line
        expected = ["S", str(seq), str(target), str(pos)]
        assert fields[:4] == expected and fields[5] == mode, line
        return int(fields[4])

    def spontaneous(timeout=2.0):
        line = read_line(rx, timeout)
        print("RX", line)
        return line

    assert spontaneous(30) == "READY MCU"
    # 명령을 아직 수용하지 않았다면 자발적인 HOLD가 없어야 한다.
    assert not select.select([rx], [], [], 0.20)[0], "첫 명령 전 추가 출력"
    first = status(request("C 1 1200"), 1, 1000, 0, "LIMIT")
    assert request("C 1 -50") == "E 1 STALE"
    assert request("C 2 7x") == "E 0 FORMAT"
    hold = status(spontaneous(), 1, 596, 596, "HOLD")
    print(f"first_hold_ms={hold-first}")
    assert hold - first >= 150, (first, hold)
    assert not select.select([rx], [], [], 0.20)[0], "HOLD 반복 전송"
    second = status(request("C 2 590"), 2, 590, 596, "OK")
    recovered = status(spontaneous(), 2, 590, 590, "HOLD")
    print(f"second_hold_ms={recovered-second}")
    assert second >= hold and recovered - second >= 150, (hold, second, recovered)
    print("probe OK")


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("검증문이 필요하므로 Python -O 옵션을 제거한다.")
    parser = argparse.ArgumentParser(description=__doc__)
    dest = parser.add_mutually_exclusive_group()
    dest.add_argument("--elf", default="build-qemu/zephyr/zephyr.elf")
    dest.add_argument("--serial", help="예시 /dev/ttyACM0")
    with connect(parser.parse_args()) as ports:
        probe(*ports)
