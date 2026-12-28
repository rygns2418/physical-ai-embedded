# 보드가 없을 때의 대체 경로

## 바뀌는 장치와 유지되는 코드

본 과정에서 AP는 PC에서 구동한 QEMU ARM64다. 이 페이지에서는 실물 MCU도 가상 기계로 바꾼다. 총 두 프로세스가 실행된다. ARM64 하나와 LM3S6965 하나다. 두 관절은 MCU 한 개의 독립된 두 상태로 표현한다.

실물용 실행 파일과 가상용 실행 파일을 구분한다. `bare/build-lm3s`, `mcu/build-axis`의 파일은 가상 기계 전용이다. 두 환경은 `mcu/src/control.c`의 명령 처리와 관절 모형을 공유한다.

| 구분 | 본 과정 | 보드가 없을 때 |
| --- | --- | --- |
| MCU | STM32F103RB | QEMU LM3S6965EVB |
| 베어메탈 빌드 | f103 · 플래시 0x08000000 | lm3s · 플래시 0x00000000 |
| Zephyr 보드 | axis_f103 | axis_m3 |
| 통신 | USART2와 ST-LINK 가상 직렬 포트 | UART0과 QEMU 표준 입출력 |
| 연결 명령 | --serial "$PORT" | --qemu |
| 상위 AP | ARM64 virt와 TF-A | 동일한 ARM64 virt와 TF-A |

## 01–04단원 · 같은 C 함수 시험

[1단계 펌웨어](design/firmware.md)의 PC 실습을 마치고 Ubuntu에 `qemu-system-arm`을 설치한다. 아래 명령은 platform 폴더에서 실행한다. `run.sh`는 먼저 정해진 시각의 여섯 행을 출력하는 이미지를, 그다음 UART 명령을 처리하는 이미지를 실행한다.

```bash
sudo apt install qemu-system-arm
python3 check.py 1
bash bare/run.sh
```

0, 20, 40, 60 ms에서 0, 80, 160, 240 mrad가 나온다. UART 시험은 `READY MCU`에서 시작해 `probe OK`로 끝난다. QEMU가 진단 메시지를 표준 오류에 출력할 수 있다. 프로그램의 응답 행과 구별한다.

## 05단원 · Zephyr 보드 정의 비교

[Zephyr 도구 설치](mcu/README.md)를 마친 뒤 가능하면 실물용 `axis_f103`의 장치 트리 과제도 작성하고 빌드한다. 보드 없이 ELF와 생성 설정을 검사할 수 있다. 다음으로 실물 기판에 기록하는 단계만 아래 명령으로 대체한다. `axis_m3.dts`에서 직렬 장치 별칭이 uart0을 가리키는지 살핀다.

```bash
. "$HOME/pai-west42/bin/activate"
export ZEPHYR_BASE="$HOME/pai-z42/zephyr"
west build -p always -b axis_m3 -d mcu/build-axis mcu -- -DBOARD_ROOT="$PWD/bsp"
python3 check.py 2 --virtual
```

가상 보드에서 수행하는 왕복 시험은 프로토콜의 요구조건을 확인한다. 실제 배선, 발진기 오차, USB 지연을 관찰할 때는 [본 과정 2단계](design/zephyr.md)로 돌아간다. 실물 기판이 있는 독자는 이 절을 실행할 필요가 없다.

## 06–12단원 · AP와 제어기 연결

06–09단원의 [리눅스 실습](design/linux-system.md)은 공통이다. `python3 check.py 3`까지 진행한 다음 아래 명령으로 10단원 시간을 측정하고 11단원의 고정 명령을 보낸다. 12단원에서 위치 제어 함수를 완성한 후 마지막 두 명령을 실행한다.

```bash
python3 mcu/tests/schedule.py --elf mcu/build-axis/zephyr/zephyr.elf
python3 -m arm.single --chain --open-loop
cp arm/out/axis-uart.csv arm/out/open-loop.csv
python3 check.py 4
python3 -m arm.single --chain --goal 600 --gain 0.65
```

## 13–18단원 · 두 관절과 학습 모델

각 단계의 구현 과제는 본 과정과 같다. ROS 2 관찰 노드를 연결할 때만 `arm.demo` 명령에 `--ros`를 덧붙인다. 아래에서 `--qemu`는 MCU를 가상 기계로 바꾼다. `--chain`은 상위 AP에서 TF-A와 U-Boot를 거치도록 한다.

```bash
python3 check.py 5
python3 -m arm.demo --chain --qemu --mode control
python3 -m arm.demo --mode control
python3 -m arm.inspect arm/out/qemu-control.csv --compare arm/out/pc-control.csv --sample 48
python3 -m arm.dataset --chain --qemu
python3 -m arm.learn --episodes arm/out/qemu-episodes.csv --float-only
```

17단원에 도착하면 가중치 양자화를 구현하고 아래 실험을 마친다. 실행의 모든 명령에는 앞서 쓴 동일한 `platform` 작업 폴더가 필요하다.

```bash
python3 check.py 6
python3 -m arm.learn --episodes arm/out/qemu-episodes.csv
bash arm/build.sh
python3 -m arm.demo --chain --qemu --mode edge
python3 -m arm.inspect arm/out/qemu-edge.csv --compare arm/out/qemu-control.csv --sample 48
```

이후 [시스템 통합 실습](design/integration.md)에서 같은 기록을 읽는다. 실물 경로로 옮기면 파일 이름 앞부분이 `qemu-`에서 `nucleo-`로 바뀐다.
