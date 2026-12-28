# Zephyr RTOS 포팅과 주변장치 제어

## 하드웨어와 소프트웨어의 경계

첫 단계에서는 메모리에 미리 넣어 둔 명령과 시각을 사용했다. 이제 직렬 포트로 명령을 받고 커널 타이머가 위치를 갱신하도록 바꾼다. 이전 단계의 `control.c`, `control.h`가 입력과 출력을 계산한다. `mcu/src/main.c`는 Zephyr의 장치 API와 시간 서비스를 연결한다.

두 가지 환경을 차례로 준비한다. 먼저 Zephyr가 제공하는 `qemu_cortex_m3`로 도구와 애플리케이션을 확인한다. 이어서 기존 SoC 지원 코드를 활용해 교육용 가상 보드 `axis_m3`의 보드 정의를 직접 작성한다. 두 번째 환경도 QEMU의 LM3S6965EVB를 쓴다. 새 PCB를 설계하는 작업은 포함하지 않는다.

## 개발 환경과 기준 보드

[Zephyr 실습서의 3~4절](../mcu/README.md)에 따라 west, Zephyr 4.2.0과 Arm 도구를 설치한다. 처음 설치할 때만 작업 공간을 만들고, 새 터미널에서는 아래와 같이 가상 환경을 다시 활성화한다. 모든 명령은 `platform`에서 실행한다.

```bash
. "$HOME/pai-west42/bin/activate"
export ZEPHYR_BASE="$HOME/pai-z42/zephyr"
west build -b qemu_cortex_m3 -d mcu/build-qemu mcu
python3 mcu/tests/probe.py --elf mcu/build-qemu/zephyr/zephyr.elf
```

첫 화면에서 `READY MCU`가 나오면 UART 드라이버가 초기화된 것이다. 그 다음에는 목표를 바꾼 명령과 위치 응답을 관찰한다. 타이머가 동작해야 마지막에 `probe OK`가 표시된다.

## 보드 지원 파일 작성

[Zephyr Board Porting Guide](https://docs.zephyrproject.org/latest/hardware/porting/board_porting.html)의 보드 디렉터리 구성을 따라, 프로젝트 안에 별도의 보드 루트를 둔다. 이 방식은 Zephyr 소스 트리를 직접 수정하지 않아도 된다. 실습 파일은 `bsp/boards/others/axis_m3`에 있다.

| 파일 | 설계자가 정하는 내용 |
| --- | --- |
| board.yml | 보드 이름 axis_m3와 지원 SoC ti_lm3s6965 |
| Kconfig.axis_m3 | 대상 SoC 선택 |
| Kconfig | 가상 실행 환경 선택 |
| axis_m3.dts | 플래시와 SRAM, UART0, joint-uart 별칭 |
| axis_m3_defconfig | 시계 주파수, 직렬 드라이버와 에뮬레이터 기본 설정 |

먼저 보드 디렉터리를 읽고 `axis_m3.dts`에서 `chosen`과 `aliases`가 다른 역할을 하는 이유를 찾는다. `chosen`의 플래시와 SRAM은 부팅 가능한 이미지 배치에 사용된다. `joint-uart`는 애플리케이션이 읽는 이름이다. 핀과 장치 번호가 달라져도 애플리케이션은 이 이름을 계속 사용한다.

실습용 ZIP의 `bsp/boards/others/axis_m3/axis_m3.dts`에 별칭과 UART0 구성을 추가한다. `mcu/boards/qemu_cortex_m3.overlay`에서 어떤 속성을 선언했는지 먼저 살펴보자. 다음 명령은 완성한 `bsp`를 독립된 보드 루트로 사용한다.

```bash
west build -b axis_m3 -d mcu/build-axis mcu -- -DBOARD_ROOT="$PWD/bsp"
grep -E 'joint-uart|current-speed' mcu/build-axis/zephyr/zephyr.dts
grep -E '^CONFIG_(BOARD|SYS_CLOCK_TICKS_PER_SEC|UART_STELLARIS_PORT_)' mcu/build-axis/zephyr/.config
python3 mcu/tests/probe.py --elf mcu/build-axis/zephyr/zephyr.elf
```

직렬 통신 설정은 115200 baud, 8N1이다. 실제로 포팅할 때 이 SoC의 사용하지 않는 UART1과 UART2 설정이 켜져 있으면 드라이버가 두 장치의 `current_speed`까지 읽어 빌드 오류를 낼 수 있다. 이 보드는 UART0만 쓰므로 `axis_m3_defconfig`에서 나머지 두 포트를 껐다. 입력한 설정과 최종 `.config`를 나란히 보는 습관이 중요하다.

## 실시간 동작을 나누는 방법

1 ms마다 실행되는 `on_tick`은 경과 시간을 읽고 위치만 갱신한다. 문자열을 조립하고 송신하는 작업은 메인 스레드에서 처리한다. 30바이트를 115200 bit/s, 8N1로 보내는 데 선로에서만 약 2.60 ms가 필요하다. 타이머 만료 함수 안에서 이 작업이 끝나기를 기다리면 다음 갱신 시각을 넘길 수 있다.

단일 코어에서 새 목표를 설치할 때는 `irq_lock`으로 짧게 보호한다. 만료 이벤트가 있다면 복사해 두고 잠금을 푼 뒤 출력한다. `volatile`만으로 순번, 목표, 시각 세 값의 일관성을 보장할 수 없는 이유를 코드에서 찾아보자. [Zephyr 타이머 문서](https://docs.zephyrproject.org/latest/kernel/services/timing/timers.html)의 만료 함수 실행 문맥과 비교한다.

## 독립 설계와 다음 단계

`mcu/boards/nucleo_f103rb.overlay`에서 같은 별칭이 실제 보드에서는 어느 UART를 선택하는지 확인한다. 실물 선택 경로에서는 [보드 이식 실습서 5~7절](../mcu/README.md)을 이용한다. 두 경로 모두 관절은 소프트웨어 모형이다.

두 개의 독립된 MCU를 사용하는 최종 시스템에서는 같은 ELF를 별도 프로세스에 한 번씩 올린다. 각 프로세스에 자기 위치, 명령 번호와 시계가 생긴다. `mcu/build-axis/zephyr/zephyr.elf`는 다음 실습을 위해 보관하고, 단일 관절 보충 실습에 쓰는 `mcu/build-qemu`도 남겨 둔다.

[다음 단계 · 임베디드 리눅스 구축](linux-system.md)