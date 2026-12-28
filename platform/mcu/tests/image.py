"""Inspect ARM ELF files and the generated Zephyr board configuration, without a probe."""
import re
import struct
import sys
from pathlib import Path

BASE = Path(__file__).resolve().parents[2]
ROM = 0x08000000
RAM = 0x20000000
ROM_SIZE, RAM_SIZE = 128*1024, 20*1024


def require(ok, message):
    if not ok:
        raise ValueError(message)


def inspect(path, bare=False):
    data = path.read_bytes()
    require(data[:6] == b"\x7fELF\x01\x01" and struct.unpack_from("<H", data, 18)[0] == 40,
            "Expected ELF32 little-endian Arm")
    phoff = struct.unpack_from("<I",data,28)[0]
    width, count = struct.unpack_from("<HH",data,42)
    vector = None
    rom_end, ram_end = ROM, RAM
    for n in range(count):
        kind, off, va, pa, size, mem, flags, align = struct.unpack_from("<8I",data,phoff+n*width)
        if kind != 1 or mem == 0:
            continue
        require(off+size <= len(data) and size <= mem, "Bad ELF file segment")
        if size:
            require(ROM <= pa and pa+size <= ROM+ROM_SIZE, "Outside STM32 flash")
            rom_end = max(rom_end,pa+size)
        if RAM <= va < RAM+RAM_SIZE:
            require(va+mem <= RAM+RAM_SIZE,"RAM overflow")
            ram_end = max(ram_end,va+mem)
        else:
            require(ROM <= va and va+mem <= ROM+ROM_SIZE, "Outside STM32 memory map")
        if pa == ROM and size >= 8:
            vector = struct.unpack_from("<II",data,off)
    require(vector, "No STM32 reset vector at 0x08000000")
    sp, pc = vector
    require(RAM < sp <= RAM+RAM_SIZE and sp%8 == 0, "Stack address or alignment")
    require(ROM <= pc < rom_end and pc & 1, "Expected a Thumb reset vector")
    if bare:
        require(sp == RAM+RAM_SIZE and ram_end+2048 <= sp, "Check bare-metal stack reservation")
    print(path.name, f"MSP={sp:#010x} reset={pc:#010x}",
          "flash span", rom_end-ROM, "RAM span", ram_end-RAM)


def board():
    target = BASE/"mcu/build-f103/zephyr"
    cfg = (target/".config").read_text().splitlines()
    dts = re.sub(r"/\*.*?\*/","",(target/"zephyr.dts").read_text(), flags=re.S)
    for k in ['BOARD="axis_f103"', 'UART_STM32=y', 'SYS_CLOCK_TICKS_PER_SEC=1000',
              'SYS_CLOCK_HW_CYCLES_PER_SEC=64000000', 'FLASH_SIZE=128', 'SRAM_SIZE=20']:
        require("CONFIG_"+k in cfg, k)
    require("CONFIG_CONSOLE=y" not in cfg and "CONFIG_UART_CONSOLE=y" not in cfg,
            "The protocol needs exclusive use of USART2")
    require(re.search(r"joint-uart\s*=\s*&usart2\s*;",dts), "Check joint-uart")
    section = re.search(r"usart2:\s*serial@40004400\s*\{(.*?)\};",dts,re.S)
    require(section,"Missing USART2")
    serial = re.sub(r"\s+", "",section.group(1))
    for item in ['status="okay";', 'pinctrl-0=<&usart2_tx_pa2&usart2_rx_pa3>;',
                 'parity="none";', 'stop-bits="1";']:
        require(item in serial, item)
    for key, value in [("data-bits", 8),("current-speed",115200)]:
        match = re.search(key+r"=<(0x[0-9a-fA-F]+|\d+)>;",serial)
        require(match and int(match.group(1),0)==value, key)
    require("hw-flow-control;" not in serial, "Disable hardware flow control")
    inspect(target/"zephyr.elf")
    print("axis_f103 · PA2 TX / PA3 RX · USART2 115200 8N1 · 1 ms tick")


if __name__ == "__main__":
    try:
        if sys.argv[1:] == ["bare"]:
            for name in ["boot","uart"]:
                inspect(BASE/f"bare/build-f103/{name}.elf",True)
        elif sys.argv[1:] == ["zephyr"]:
            board()
        else:
            raise ValueError("python3 mcu/tests/image.py bare|zephyr")
    except (ValueError,OSError) as exc:
        raise SystemExit(str(exc)) from None
