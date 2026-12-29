# STM32 기반 Zephyr RTOS 포팅과 주변장치 제어

## Zephyr 보드 포팅의 범위

STM32F103 칩에는 직렬 통신 장치인 USART2가 들어 있다. 하지만 칩의 어느 핀이 보드의 USB 연결부까지 이어지는지는 회로를 설계할 때 정한다. Zephyr에 칩 지원 코드가 있어도 새 보드의 배선을 따로 알려 줘야 하는 이유다.

NUCLEO-F103RB에서는 USART2의 송신 핀 PA2와 수신 핀 PA3가 ST-LINK의 가상 직렬 포트에 연결된다. 실습 04에서는 이 경로를 레지스터로 직접 설정한다. 실습 05에서는 같은 경로를 Zephyr의 보드 정의에 기술한 뒤, 응용 코드가 장치에 접근하는 과정을 다음 세 층으로 나누어 살펴본다.

| 구분 | 이 프로젝트에서 정하는 내용 | 확인할 곳 |
| --- | --- | --- |
| 칩 지원 | USART2의 주소와 인터럽트처럼 STM32F103xB에 공통인 정보 | Zephyr가 제공하는 STM32F1 계열 장치 트리 |
| 보드 정의 | USART2에 연결되는 핀, 클록 구성과 통신 속도 | axis_f103.dts의 usart2 노드와 joint-uart 별칭 |
| 응용 프로그램 | 직렬 포트에서 명령을 읽고 1 ms마다 두 관절의 위치를 계산하는 순서 | mcu/src/main.c의 poll_input과 on_tick |

주변장치와 제어 계산을 분리했는지는 보드를 바꾸는 상황을 가정하면 알 수 있다. 다음 제품에서 같은 칩의 다른 직렬 포트를 쓴다면 보드 정의의 포트와 핀, 별칭을 바꾼다. 프로그램이 쓰는 별칭과 통신 규칙이 같으면 목표 각도와 경과 시간을 처리하는 control.c는 그대로 쓸 수 있다.

## 실습 04 · 베어메탈 환경의 USART2 직렬 통신과 SysTick 타이머

실습 03의 `boot.elf`는 코드에 적힌 명령을 한 번 읽고 여섯 시점의 각도를 출력했다. 이번에는 프로그램을 다시 올리지 않고도 PC에서 목표를 바꿔 보자. 앞서 함께 빌드한 `uart.elf`는 USB 케이블을 통해 새 명령을 받고, 보드의 타이머로 시간을 재서 다음 각도를 계산한다. 이 단계까지는 운영체제가 없다.

`bare/f103.c`에서 먼저 GPIOA와 USART2의 클록을 켠다. PA2에는 대체 기능 푸시풀 출력을, PA3에는 입력을 선택한다. GPIOA_CRL에서 두 핀의 여덟 비트만 지우고 0x4A를 해당 자리에 넣는다. 다른 핀에 쓰인 설정은 보존한다. ST-LINK VCP와 연결된 이 핀들은 펌웨어를 바꾼 뒤에도 그대로 쓴다.

| 항목 | 베어메탈에서 설정 | 확인할 값 |
| --- | --- | --- |
| 기준 클록 | 하드웨어 리셋 후 HSI, AHB와 APB1 분주 없음 | 8 MHz |
| USART2 | 8,000,000 / 115,200에 가장 가까운 정수 | BRR 69, 약 115,942 baud |
| SysTick | 1 ms마다 코어 시계 8,000회 | LOAD 7,999 |
| 시간 표현 | 인터럽트는 ticks를 1씩 증가 | 주 반복문은 이전 값과의 차만큼 전진 |

타이머를 분리한 이유를 생각해 보자. 새 명령이 40 ms마다 온다면 40 ms 안에서도 현재 위치는 달라진다. 수신한 바이트가 없을 때도 `joint_advance`가 실행되어야 한다. 카운터가 0으로 돌아가는 경계는 부호 없는 32비트 차이로 처리한다. 두 번 읽는 동안 한 바퀴 전체를 넘지 않는다는 전제가 있다.

## 베어메탈에서 첫 왕복 기록 남기기

[1단계](firmware.md)의 기판과 포트 설정을 유지한다. 직렬 모니터를 닫고 ST-LINK에 전용 실습 보드 한 대만 연결한다. 아래 명령은 기판 프로그램을 교체한다. 기존 프로그램이 필요하면 다시 설치할 이미지를 확보한 뒤 진행한다.

```bash
bash bare/build.sh f103
python3 mcu/tests/image.py bare
openocd -f board/st_nucleo_f103rb.cfg \
  -c "program bare/build-f103/uart.elf verify reset exit"
export PORT=/dev/ttyACM0
python3 mcu/tests/probe.py --serial "$PORT" | tee bare/build-f103/serial.txt
```

시험기가 RESET을 요청하면 그때 한 번 누른다. `READY MCU` 이후에 PC가 첫 명령을 보낸다. 목표가 +1,200 mrad이면 MCU는 +1,000으로 제한한다. 현재 위치는 명령을 받아들인 시점의 0이다. 150 ms 동안 유효한 명령이 더 없으면 이 모형은 149 ms까지만 전진해 596 mrad에서 목표를 유지한다. 이 값은 펌웨어가 계산한 위치다.

## 실습 05 · Zephyr 보드 포팅과 UART 드라이버·커널 타이머 연동

[Zephyr 개발 환경과 보드 이식](../mcu/README.md)의 설치 절차를 마친 뒤 원래 platform 폴더로 돌아온다. 보드와 MCU를 구분한다. 칩에 공통인 레지스터 주소와 인터럽트 정보는 Zephyr의 STM32F103xB 지원 코드를 쓴다. 회로에서 어떤 클록과 핀을 쓰는지, 앱이 어느 직렬 포트에 접근하는지는 실습용 보드 정의에서 결정한다.

`bsp/boards/others/axis_f103`은 Zephyr 원본 트리 밖에 둔 보드 디렉터리다. ST가 제공하는 보드 정의를 빌드한 뒤 앱 오버레이만 바꾸는 방법은 비교 실험에서 다룬다. 여기서는 아래 파일을 한 묶음으로 갖춘다.

| 파일 | 책임 | 실습에서 확인할 내용 |
| --- | --- | --- |
| board.yml | 보드와 SoC의 관계 | axis_f103, stm32f103xb |
| Kconfig.axis_f103 | 보드를 선택할 때 활성화할 SoC | SOC_STM32F103XB |
| axis_f103_defconfig | 기본 드라이버와 콘솔 선택 | UART 통신에 로그가 섞이지 않게 설정 |
| axis_f103.dts | 플래시와 RAM, 클록, 핀, 장치 별칭 | joint-uart와 USART2 |
| board.cmake와 support/openocd.cfg | 기록 도구와 대상 | ST-LINK와 STM32F103RB |

**직접 구현할 부분**은 axis_f103.dts의 USART2 노드다. 04단원의 PA2, PA3와 전송 형식을 장치 트리 속성으로 옮긴다. 핀 이름은 `usart2_tx_pa2`와 `usart2_rx_pa3`이다. 별칭 joint-uart는 C에서 DT_ALIAS(joint_uart)로 읽는다. 선언한 장치의 status가 okay라도 해당 드라이버가 빌드되지 않으면 응용 프로그램에서 쓸 수 없다.

```bash
. "$HOME/pai-west42/bin/activate"
export ZEPHYR_BASE="$HOME/pai-z42/zephyr"
west build -p always -b axis_f103 -d mcu/build-f103 mcu -- -DBOARD_ROOT="$PWD/bsp"
python3 check.py 2
```

## 클록이 바뀌어도 같은 통신 속도와 제어 주기를 유지하는 방법

앞 단계에서는 CPU의 초기 8 MHz를 사용했다. 새 보드 정의는 내부 8 MHz를 2로 나누고 PLL로 16배 해 64 MHz를 만든다. APB1은 다시 2로 나눈 32 MHz다. USART2 분주 설정을 숫자 69 그대로 복사하면 통신 속도가 달라진다. 같은 115200이라는 요구를 선언하고 Zephyr의 STM32 드라이버가 새 클록에 맞춰 설정하게 한다.

| 기능 | 04단원 | 05단원 |
| --- | --- | --- |
| 초기화 | reset과 링커 스크립트 | SoC 시작 코드와 Zephyr 기기 초기화 |
| 바이트 입력 | USART2_SR와 DR 직접 읽기 | uart_poll_in |
| 주기 | SysTick 누적 횟수 | k_timer와 k_uptime_get |
| 관절 계산 | control.c | 같은 control.c |
| 시험 | probe.py | 같은 probe.py |

mcu/src/main.c의 `K_TIMER_DEFINE`는 타이머가 만료되면 호출할 함수로 `on_tick`을 등록한다. `k_timer_start`의 두 시간 인수가 모두 1 ms이므로 첫 만료까지 기다리는 시간과 이후 반복 주기가 같다. [Zephyr 커널 타이머 문서](https://docs.zephyrproject.org/latest/kernel/services/timing/timers.html)에 설명된 대로 만료 함수는 시스템 클록 인터럽트가 처리한다. 그래서 on_tick은 두 관절을 갱신하고, 주 스레드는 문자열을 조립하고 응답을 보낸다. 인터럽트 처리 중에 긴 문자 출력을 기다리면 다음 주기 처리에 영향을 줄 수 있다. 공유 상태를 복사하거나 명령을 수용할 때만 짧게 인터럽트를 잠그고 송신은 잠금을 푼 뒤에 한다.

## 같은 기판에서 이식 결과 비교

`python3 check.py 2`가 확인하는 대상은 빌드 결과다. 실물 기판에서 비교하려면 아래 순서로 04단원의 프로그램을 교체한다. 포트 이름은 앞에서 선택한 값을 사용한다. 보드가 없으면 여기서 [가상 MCU 대체 경로](../virtual.md)를 따른다.

```bash
west flash -d mcu/build-f103 -r openocd
python3 mcu/tests/probe.py --serial "$PORT" | tee mcu/build-f103/serial.txt
grep -E 'RX |probe OK' bare/build-f103/serial.txt
grep -E 'RX |probe OK' mcu/build-f103/serial.txt
```

두 파일의 시각이나 왕복 시간은 서로 다를 수 있다. 먼저 형식과 순번, 제한값, 596 mrad에서 멈춘 이유를 비교한다. 이식 후에는 별도의 설정 없이 둘째 관절용 `D` 명령과 주기 측정용 `T`도 받을 수 있다. 한 기판 안에 각자 위치와 목표를 가진 두 구조체가 있다. **이제 보드와 펌웨어를 그대로 둔다.** 다음 단계에서는 이 MCU에 목표를 보낼 ARM64 AP를 PC에서 준비한다.

[Zephyr 보드 포팅 지침](https://docs.zephyrproject.org/latest/hardware/porting/board_porting.html)과 [Zephyr 4.2.0의 STM32F1 클록 코드](https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/drivers/clock_control/clock_stm32f1.c)에서 클록 소스와 분주 관계를 대조한다.
