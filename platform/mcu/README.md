# Zephyr 개발 환경과 NUCLEO 보드 이식

## 1. 실습의 기준 보드

[베어메탈 단계](../design/firmware.md)의 NUCLEO-F103RB 한 장을 사용한다. 이 문서의 명령은 모두 `platform`에서 시작한다. 04단원의 베어메탈 UART 시험을 마친 다음 도구를 설치하고, [2단계 실습](../design/zephyr.md)의 보드 정의를 작성한다.

칩의 주변장치 주소와 인터럽트 배치는 Zephyr가 제공한다. `bsp/boards/others/axis_f103`은 이 칩을 얹은 보드의 메모리와 클록, 직렬 포트 연결을 정의한다. 새 앱이 쓰는 장치는 joint-uart라는 별칭 하나다. 실물 장비가 없는 경우에만 [대체 실습서](../virtual.md)에서 다른 보드에 같은 앱을 이식한다.

### 설계 원칙과 파일

- [src/control.c](src/control.c)와 [헤더](src/control.h)는 RTOS에 의존하지 않는다. 입력 한 바이트씩을 조립하는 부분, 시간에 따른 움직임, 명령 수용, 응답 인코딩을 분리했다.
- [src/main.c](src/main.c)는 Zephyr에 현재 시각과 직렬 통신을 요청한다. 동일한 상태를 만지는 부분에서만 인터럽트를 잠시 막는다. 두 대상이 모두 단일 코어라는 조건을 빌드 때 확인한다.
- [prj.conf](prj.conf)는 앱이 사용하는 기능을, [axis_f103.dts](../bsp/boards/others/axis_f103/axis_f103.dts)는 기판의 장치 연결을 정한다. 기존 지원 보드와 비교할 때는 boards 폴더의 오버레이를 쓴다. [CMakeLists.txt](CMakeLists.txt)는 두 C 파일을 앱에 포함한다.
- [tests/host.c](tests/host.c)는 오차 없는 가상 시각으로, [tests/probe.py](tests/probe.py)는 실제 실행 중인 대상의 직렬 포트로 시험한다.

## 2. 먼저 시간에 대한 약속을 고정한다

통신 설정은 **115200 baud, 8N1, 흐름 제어 없음, ASCII, LF 한 바이트로 종료**다. 부팅할 때 MCU가 `READY MCU` 한 줄을 보낸다. 신규 세션은 MCU 재부팅으로 시작한다. 첫 명령 전에는 시간이 흘러도 다른 응답이 없다.

| 방향 | 줄 형식 | 의미 |
|---|---|---|
| 상위 컴퓨터 → MCU | `C <seq> <target>` | 첫째 축 순번과 목표 위치(mrad) |
| 상위 컴퓨터 → MCU | `D <seq> <target>` | 둘째 축 순번과 목표 위치(mrad), Zephyr에서 추가 |
| PC → MCU | `T` | 타이머 횟수와 최소·최대 간격(사이클), 사이클 주파수(Hz) 조회 |
| MCU → 상위 컴퓨터 | `S <seq> <applied> <pos> <tick> OK` | 채택한 목표, 처리 시점의 위치, 부팅부터 지난 ms |
| MCU → 상위 컴퓨터 | `S <seq> <applied> <pos> <tick> LIMIT` | 목표가 ±1,000 mrad를 넘어 가까운 한계로 제한됐다 |
| MCU → 상위 컴퓨터 | `E <seq> STALE` | 마지막으로 수용한 순번 이하라서 거부했다 |
| MCU → 상위 컴퓨터 | `E 0 FORMAT` | 문법, 길이 또는 순번 범위가 잘못됐다 |
| MCU → 상위 컴퓨터 | `S <seq> <pos> <pos> <tick> HOLD` | 새 목표가 끊겨 현재 위치를 목표로 다시 설정했다 |

순번은 1~2,147,483,647의 십진 숫자열이다. 번호가 건너뛰어도 더 크면 수용한다. 최댓값 이후에는 새 세션을 시작한다. 목표는 부호를 생략할 수 있는 십진 정수다. 필드 사이에 공백을 한 칸씩 쓴다. LF 앞의 본문은 최대 63바이트로 정했다. CR, 널 문자, 소수점과 끝에 붙는 쓰레기 문자는 거부한다. 과도하게 긴 줄은 다음 LF까지 버려 뒷부분이 새 명령이 되는 일을 막는다. 자리수가 긴 목표는 한계를 넘었다는 사실만 보존하며 문법은 끝까지 검사한다.

### 움직임과 만료를 손으로 계산하기

위치가 0인 상태에서 시각 1,000 ms에 `C 1 1400`을 보낸다. 즉시 나오는 `LIMIT`은 명령을 채택한 결과다. 아직 위치는 0이다. 매 1 ms마다 목표 쪽으로 최대 4 mrad를 이동하되 남은 거리가 작으면 그만큼만 이동한다. 4 mrad/ms는 4 rad/s다.

마지막으로 명령을 받아들인 뒤 1 ms부터 149 ms까지 한 번에 4 mrad씩 총 149번 움직인다. 150 ms가 된 시점에는 만료 검사를 먼저 적용해 149 × 4 = 596 mrad에서 멈춘다. 이때 한 번만 HOLD를 보낸다. 1,040 ms에 같은 순번이 도착해도, 1,149 ms에 문법 오류가 들어와도 만료 시각은 그대로다. 수용할 수 있는 새 명령이 정확히 150 ms에 도착하면 이전 주기의 HOLD와 새 응답을 순서대로 보낸다.

시간이 건너뛰면 `joint_advance`는 마지막 갱신에서부터 149 ms 경계까지 유효했던 간격만 누적한다. 따라서 중간에 호출이 늦어져도 596이라는 동일한 위치가 나올 수 있다. 로그의 tick은 소프트웨어가 사건을 처리한 시각이다. 위치가 맞는다는 사실만으로 모든 타이머 콜백이 정시에 실행되었다고 판단할 수 없다.

### 호스트 회귀 시험

`platform`에서 실행한다. 호스트 시험은 Zephyr 설치 전에도 실행할 수 있다.

```sh
cc -std=c11 -Wall -Wextra -Werror -Imcu/src mcu/src/control.c mcu/tests/host.c -o control_test
./control_test
```

앞부분의 기대 출력은 다음과 같다. 마지막에는 `control OK`가 나와야 한다. 검사문을 비활성화하는 `-DNDEBUG`는 쓰지 않는다.

```text
S 1 1000 0 1000 LIMIT
E 1 STALE
E 0 FORMAT
S 1 596 596 1150 HOLD
S 2 590 596 1600 OK
S 3 590 592 1601 OK
S 4 -1000 590 1602 OK
```

## 3. Zephyr 4.2.0 작업 공간 준비

이미 설치한 `pai-z42`와 `pai-west42`가 있으면 재사용한다. 아래 명령은 빈 경로에 처음 설치할 때만 사용한다. Ubuntu 24.04 x86-64 환경과 인터넷 연결이 필요하다. 실물 USB를 사용하려면 장치 접근 권한이 있는 Linux 환경을 준비한다.

```sh
sudo apt update
sudo apt install git cmake ninja-build gperf ccache dfu-util device-tree-compiler wget \
  python3-dev python3-venv python3-tk xz-utils file make gcc gcc-multilib \
  g++-multilib libsdl2-dev libmagic1 libusb-1.0-0 openocd python3-serial
python3 -m venv "$HOME/pai-west42"
. "$HOME/pai-west42/bin/activate"
python -m pip install west pyserial
west init --mr v4.2.0 "$HOME/pai-z42"
(
  cd "$HOME/pai-z42" || exit 1
  west update
  west zephyr-export
  west packages pip --install
  cd zephyr || exit 1
  cat SDK_VERSION
  west sdk install --toolchains arm-zephyr-eabi
)
```

새 터미널을 열면 아래처럼 가상 환경과 기준 경로를 복구한다. 다른 디렉터리에 설치했다면 두 경로만 맞춘다. Zephyr 4.2.0 소스의 SDK 기준 버전은 0.17.2다. 실험 기록에 도구 버전을 함께 남긴다.

```sh
. "$HOME/pai-west42/bin/activate"
export ZEPHYR_BASE="$HOME/pai-z42/zephyr"
git -C "$ZEPHYR_BASE" describe --tags --always
west --version
python -m serial.tools.list_ports -v
```

## 4. 실물 보드용 빌드와 장치 트리 읽기

아래 명령에서 BOARD_ROOT에는 boards 폴더의 부모를 지정한다. 생성된 zephyr.dts는 포함 파일과 보드 설정을 합친 실제 장치 트리다. 헤더에서 찾은 이름만 확인하고 넘어가지 말고 최종 USART2의 주소와 핀도 읽는다.

```bash
west build -p always -b axis_f103 -d mcu/build-f103 mcu -- -DBOARD_ROOT="$PWD/bsp"
grep -E 'joint-uart|usart2:|usart2_tx_pa2|usart2_rx_pa3' mcu/build-f103/zephyr/zephyr.dts
grep -E '^CONFIG_(BOARD|UART_STM32|SYS_CLOCK_TICKS_PER_SEC|SYS_CLOCK_HW_CYCLES_PER_SEC)=' mcu/build-f103/zephyr/.config
python3 check.py 2
```

확인 항목은 플래시와 SRAM, 초기 스택 범위, Thumb 리셋 주소, 64 MHz 클록, 초당 1000틱, USART2와 PA2·PA3이다. MCU의 초기 스택은 베어메탈 단계에서 RAM 끝에 두었다. Zephyr는 인터럽트와 스레드별 스택을 관리하므로 첫 워드가 무조건 0x20005000이어야 하는 것은 아니다. 이 차이를 설명하려면 메모리 안에 놓이는 스택의 범위를 먼저 확인해야 한다.

## 5. 기록과 첫 명령

기판에 연결한 외부 회로를 분리하고 ST-LINK 내장 실습 보드 한 대만 연결한다. 다음 기록 명령은 기존 프로그램을 대체한다. 다른 프로그램을 복구해야 한다면 먼저 원본을 확보한다. 포트 예시는 실제 경로에 맞게 바꾼다.

```bash
west flash -d mcu/build-f103 -r openocd
ls -l /dev/serial/by-id/
export PORT=/dev/ttyACM0
python3 mcu/tests/probe.py --serial "$PORT"
```

시험기가 포트를 열고 RESET을 요청한 뒤에 누른다. 같은 포트를 직렬 모니터가 열고 있으면 닫는다. 응답이 없을 때는 ST-LINK USB 데이터 케이블, 보드의 기본 VCP 배선, 호스트 장치 권한, 앱의 UART 콘솔 충돌을 차례로 확인한다. WSL2는 USB가 해당 Linux 환경에 전달되어야 한다. 네이티브 Ubuntu에서도 같은 명령을 사용할 수 있다.

## 6. 두 축이 한 포트를 쓸 때

04단원의 제어 프로그램은 C라는 이름의 축 하나를 썼다. Zephyr에서는 첫 바이트가 D이면 둘째 축의 상태를 고른 뒤 공통 파서로 넘긴다. 주기와 최대 이동량을 정하는 코드는 공유하지만 목표, 위치, 마지막 명령 번호와 수신 시각은 축마다 따로 저장한다.

브리지는 한 번에 한 명령을 전송하고 응답의 순번을 확인한 후 다음 축으로 넘어간다. 두 축에 걸쳐 중복되지 않는 순번을 발급한다. 예를 들어 C 95와 D 96의 상태는 각각 S 95와 S 96으로 돌아온다. 명령을 같은 시각에 적용해야 하는 장치는 두 값을 하나의 프레임에 넣거나 적용 시각을 함께 지정하는 별도 설계가 필요하다.

```bash
python3 mcu/tests/schedule.py --serial "$PORT" --samples 25
head -5 arm/out/timing.csv
```

14단원에서 사용하는 `J`는 두 관절의 현재 위치를 같이 읽는 요청이다. `J 시각 어깨 팔꿈치`로 응답한다. 시각은 기판의 32비트 ms 값이고 두 위치는 mrad다. 목표나 순번은 그대로 둔다. 150 ms 동안 제어 명령이 없으면 J 요청을 계속 보내도 HOLD 상태로 전환한다. 여러 번에 걸쳐 관측한 상태와 한 번의 동시 관측을 구별할 때 쓴다.

## 7. 타이머 간격과 왕복 시간

T 응답에서 첫 수는 부팅 후 콜백 횟수, 둘째와 셋째는 누적 최소·최대 간격, 마지막은 초당 사이클 수다. 64 MHz에서는 64,000사이클이 1 ms다. 전체 횟수를 PC에서 측정한 경과 시간으로 나누면 평균 빈도를 근사할 수 있다. 타이머를 호출한 간격과 사용자 프로그램이 바이트를 왕복한 시간은 다른 측정값이다.

매번 출력하면 출력 동작이 바로 다음 측정에 영향을 줄 수 있다. 실습에서는 타이머가 최소·최대와 횟수를 메모리에 남기고, PC가 요청한 시점에 주 스레드가 응답한다. 순간마다 어떤 지연이 발생했는지 알고 싶다면 먼저 고정 길이 링 버퍼에 여러 시각을 모아 놓고 시험 후 전송하는 방법을 설계해 보자.

## 8. 같은 보드의 다른 BSP와 대조하기

```bash
west build -p always -b nucleo_f103rb -d mcu/build-stock mcu
grep -E '^CONFIG_SYS_CLOCK_HW_CYCLES_PER_SEC=' mcu/build-{stock,f103}/zephyr/.config
```

공식 구성의 클록과 제어기용 구성의 클록이 달라도 주기와 UART 규약은 같아야 한다. 두 결과물의 최종 장치 트리에서 어떤 속성이 이 차이를 흡수하는지 찾아보자. 이 실험에서는 공식 구성으로 다시 기록할 필요가 없다. `axis_f103`을 기판에 유지하고 다음 단계로 진행한다.

## 참고한 교육과정과 공식 자료

| 자료 | 반영한 학습 단계 |
|---|---|
| [Nordic Developer Academy · nRF Connect SDK Fundamentals](https://academy.nordicsemi.com/courses/nrf-connect-sdk-fundamentals/) | 앱 구성, 장치 트리와 UART 실습의 순서를 참고했다. 여기서는 표준 Zephyr와 STM32·가상 보드를 사용하며 Nordic 전용 SDK 코드와 핀 설정은 사용하지 않는다. |
| [Zephyr Project · Zephyr Developer Bootcamp](https://www.zephyrproject.org/zephyr-developer-bootcamp/) | 공개된 워크숍의 다중 보드 구성과 디버깅 주제를 반영해 C 파일을 공유하고 보드별 오버레이와 시험 결과를 대조한다. |
| [Linux Foundation · Zephyr RTOS Programming AC6401](https://training.linuxfoundation.org/training/zephyr-rtos-programming-ac6401/) | 공개 강의계획 4·7·13장의 설정, 주기 실행, 인터럽트 경계를 참고해 오버레이 실패 실험과 타이머·송신 분리를 구성했다. |
| [Board Porting Guide](https://docs.zephyrproject.org/latest/hardware/porting/board_porting.html) · [4.2.0 고정 원문](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/doc/hardware/porting/board_porting.rst) | 기존 보드에서 앱을 이식할 때와 새 보드를 등록할 때 필요한 파일을 구분했다. 버전 차이가 있으면 4.2.0을 따른다. |
| [초기 환경 구성](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/doc/develop/getting_started/index.rst) · [west 빌드 및 플래시](https://docs.zephyrproject.org/4.2.0/develop/west/build-flash-debug.html) | 전용 가상 환경, SDK 설치와 대상별 빌드 디렉터리 선택을 확인했다. |
| [NUCLEO-F103RB 핀과 VCP](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/boards/st/nucleo_f103rb/doc/index.rst) · [보드 DTS](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/boards/st/nucleo_f103rb/nucleo_f103rb.dts) · [QEMU DTS](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/boards/qemu/cortex_m3/qemu_cortex_m3.dts) | 보드의 실제 UART 레이블, TX/RX 연결과 기본 콘솔을 대조했다. |
| [Devicetree HOWTO](https://docs.zephyrproject.org/4.2.0/build/dts/howtos.html) · [Kconfig 값 설정](https://docs.zephyrproject.org/4.2.0/build/kconfig/setting.html) | 오버레이 검색 순서와 보드 기본 설정을 앱 설정으로 바꾸는 과정을 확인했다. |
| [타이머](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/doc/kernel/services/timing/timers.rst) · [UART 폴링 API](https://docs.zephyrproject.org/4.2.0/hardware/peripherals/uart.html) | 타이머 만료 문맥, 폴링의 대기 특성과 시간 측정 경계를 확인했다. |
