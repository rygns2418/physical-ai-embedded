# Cortex-M 펌웨어 설계와 STM32 초기 구동

## 설계 대상과 개발 순서

처음 각도가 0이고 목표가 240 mrad일 때 관절은 한 번에 목표로 건너뛰지 않는다. 1 ms에 4 mrad를 움직인다면 20 ms 뒤에는 80 mrad다. 이 계산을 C 함수로 만들어 PC에서 시험한다. 다음에는 STM32 칩 안의 프로세서인 Cortex-M3가 실행할 수 있도록 PC에서 같은 소스를 교차 컴파일한다. 운영체제가 없는 이 환경을 **베어메탈**이라고 부른다.

웹 교과서에서 직접 작성할 **시작 코드 ZIP**이나 동작을 먼저 확인할 **완성 코드 ZIP**을 내려받아 Ubuntu 24.04 또는 WSL2의 전용 작업 폴더에 푼다. 시작 코드는 `student/platform`, 완성 코드는 `platform`에 있다. 이 과정의 명령은 별도 표시가 없으면 항상 압축을 푼 `platform` 폴더에서 실행한다. [실습 준비물](../MATERIALS.md)에서 경로와 도구를 먼저 확인한다.

```bash
sudo apt update
sudo apt install build-essential gcc-arm-none-eabi libnewlib-arm-none-eabi binutils-arm-none-eabi openocd python3-serial
ls bare/boot.c mcu/src/control.c mcu/src/control.h
```

## 실습 01 · 임베디드 C의 정수 연산과 관절 운동 모델 설계

회전각은 1 rad의 1,000분의 1인 mrad, 시간은 ms로 나타낸다. `mcu/src/control.h`의 `struct joint`를 열어 다음 값을 찾는다. 목표와 현재 위치를 별도로 저장해야 아직 이동 중인 상태를 표현할 수 있다.

| 필드 | 의미 | 값의 예 |
| --- | --- | --- |
| seq | 마지막으로 받아들인 명령 번호 | 1 |
| target | 관절이 향하는 위치 | 240 mrad |
| pos | 현재 위치 | 80 mrad |
| accepted_ms | 유효한 명령이 들어온 시각 | 0 ms |
| updated_ms | 모형을 마지막으로 계산한 시각 | 20 ms |

명령 `C 1 240`은 1번 명령으로 목표를 240 mrad로 설정한다. 1 ms에 최대 4 mrad를 움직이므로 20 ms 뒤에는 80, 40 ms 뒤에는 160에 도달한다. 목표가 190이라면 60 ms에는 30만 더 움직인다. 목표를 지나치지 않는 마지막 구간이 구현의 핵심이다.

## 직접 구현할 부분

`mcu/src/control.c`에서 `joint_command`는 명령 수용을, `joint_advance`는 경과 시간에 따른 위치 변화를 맡는다. 두 함수를 한 번에 합치면 명령이 오지 않는 동안 위치가 바뀌지 않는 문제가 생긴다. 시간만 흐르는 상황을 처리할 수 있도록 분리한다.

시작 코드 ZIP에서 `mcu/src/control.c`의 `step_position`을 작성한다. 힌트와 참고 구현은 웹 교과서 01단원 실습의 **작성할 부분과 힌트**와 **참고 구현 보기**에서 볼 수 있다. `dt`는 0 이상 149 이하이다. `goal - pos`의 부호를 유지하면서 한 번에 이동하는 거리를 제한한다. `joint_advance`는 이 함수를 호출해 다음 위치를 얻는다. 함수 안에서 전역 시각을 읽을 필요가 없다.

```c
/* joint_advance 위에 구현할 함수와 본문에 들어갈 호출 */
static int step_position(int pos, int goal, int dt);

/* joint_advance 안, until과 before가 정해진 다음 */
j->pos = step_position(j->pos, j->target, (int)(until - before));
```

손으로 구할 예는 `(100, -20, 10) → 60`, `(30, 35, 2) → 35`, `(12, 9, 0) → 12`다. 부호 있는 위치 차와 부호 없는 시각 차를 같은 식에 섞지 않는다. 양쪽 방향의 테스트를 통과하면 같은 파일을 2단계에서 다시 사용한다.

```bash
mkdir -p bare/build-arm
cc -std=c11 -Wall -Wextra -Werror -Imcu/src mcu/src/control.c mcu/tests/host.c -o bare/build-arm/host
bare/build-arm/host
```

## 실습 02 · Cortex-M3 크로스 컴파일과 Arm 함수 호출 규약

먼저 연결 전의 파일을 만든다. 시작 코드 ZIP의 TODO 01을 끝낸 상태여야 한다. -fno-inline은 작은 함수가 호출부 안으로 들어가는 최적화를 막아 인수 전달을 관찰하기 쉽게 만든다.

```bash
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -O1 -fno-inline -ffreestanding -g \
  -c mcu/src/control.c -o bare/build-arm/control.o
arm-none-eabi-readelf -h bare/build-arm/control.o
arm-none-eabi-objdump -d --disassemble=step_position bare/build-arm/control.o
```

일반적인 AAPCS32 호출에서 pos, goal, dt는 r0, r1, r2에 놓인다. dt를 4배 하는 연산이 왼쪽 두 비트 이동으로 바뀔 수 있다. r0에 반환할 위치를 만들 때까지의 비교와 더하기를 따라간다. 같은 C 함수를 다른 컴파일러로 빌드하면 명령 순서가 달라질 수 있다.

## 실습 03 · STM32 메모리 배치와 리셋 후 초기화

NUCLEO-F103RB의 플래시와 SRAM은 각각 128 KiB와 20 KiB다. `bare/memory.ld`는 플래시 원점을 0x08000000, RAM 원점을 0x20000000으로 지정한다. `bare/sections.ld`는 리셋 벡터를 플래시의 맨 앞에 두고, 초기값이 있는 변수를 RAM에서 읽을 수 있도록 저장 주소와 실행 주소를 따로 둔다.

```bash
bash bare/build.sh f103
python3 mcu/tests/image.py bare
arm-none-eabi-objdump -s -j .vectors bare/build-f103/boot.elf
arm-none-eabi-readelf -l bare/build-f103/boot.elf
```

첫 워드는 초기 스택 상단 0x20005000이다. 둘째 워드는 리셋 진입 주소다. 리틀 엔디언으로 적힌 바이트를 뒤집어 읽고 최하위 비트의 Thumb 표시를 확인한다. `bare/boot.c`에서 reset은 .data의 sample_ms를 플래시에서 RAM으로 복사하고 .bss의 axis를 0으로 지운다. 그 다음 USART2를 설정하고 위치 표를 보낸다. image.py은 플래시, SRAM에 들어가는 범위와 초기 스택을 ELF에서 직접 읽는다.

## 기판에 첫 프로그램 기록하기

외부 회로 없이 실습용 NUCLEO 한 장을 ST-LINK USB에 연결한다. 아래 기록 명령은 이 보드의 기존 프로그램을 바꾼다. 기존 프로그램이 필요하면 다시 설치할 이미지를 먼저 확보한다. 포트 경로는 PC마다 다르므로 아래 예시를 실제 ST-LINK의 가상 직렬 포트에 맞춘다. 보드가 없으면 [가상 MCU 대체 절차](../virtual.md)를 사용한다.

```bash
ls -l /dev/serial/by-id/
export PORT=/dev/ttyACM0
openocd -f board/st_nucleo_f103rb.cfg \
  -c "program bare/build-f103/boot.elf verify reset exit"
python3 -m serial.tools.miniterm "$PORT" 115200
```

터미널을 연 뒤 RESET을 한 번 누른다. UART는 시작하자마자 표를 한 번 보낸다. 관절 모형의 시각을 20 ms씩 증가시킨 예다. 표가 끝나면 Ctrl+]로 모니터를 닫는다.

```text
ms,target,pos
0,240,0
20,240,80
40,240,160
60,240,240
80,240,240
100,240,240
```

## 다음 단계에서 바꿀 두 가지

명령을 `C 1 -190`으로 바꾸고 다시 빌드해 위치의 부호와 마지막 이동량을 확인한다. 다음 단계에서는 프로그램에 쓰여 있던 명령을 수신한 바이트로, 미리 정한 시각을 SysTick으로 바꾼다. `control.c`에 보드 주소를 넣지 않았으므로 명령과 위치를 다루는 부분은 유지할 수 있다.

[STM32F103RB 데이터시트](https://www.st.com/resource/en/datasheet/stm32f103rb.pdf)에서 메모리 크기를, [ST UM1724](https://www.st.com/resource/en/user_manual/um1724-stm32-nucleo64-boards-mb1136-stmicroelectronics.pdf)에서 ST-LINK와 USART2 연결을 찾는다. 함수 인수 전달 기준은 [AAPCS32](https://github.com/ARM-software/abi-aa/blob/main/aapcs32/aapcs32.rst)를 참조한다.
