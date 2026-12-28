# Cortex-M 펌웨어 설계

## 설계 대상과 개발 순서

로봇 팔을 만들려면 먼저 관절 하나에 위치를 지정할 수 있어야 한다. 첫 단계에서는 고정된 한 줄의 명령을 받아 위치를 갱신하는 프로그램을 설계한다. 먼저 PC에서 C 함수를 시험하고 같은 소스를 Cortex-M3용으로 교차 컴파일한다. 운영체제가 없는 이 환경을 **베어메탈**이라고 부른다.

웹 교과서에서 직접 작성할 **실습용 ZIP**이나 동작을 먼저 확인할 **완성 예제 ZIP**을 내려받아 Ubuntu 24.04 또는 WSL2의 전용 작업 폴더에 푼다. 실습용은 `student/platform`, 완성 예제는 `platform`에 있다. 이 과정의 명령은 별도 표시가 없으면 항상 압축을 푼 `platform` 폴더에서 실행한다. [실습 준비물](../MATERIALS.md)에서 경로와 도구를 먼저 확인한다.

```bash
sudo apt update
sudo apt install build-essential gcc-arm-none-eabi libnewlib-arm-none-eabi qemu-system-arm
ls bare/boot.c mcu/src/control.c mcu/src/control.h
```

## 관절의 상태를 C 자료구조로 표현하기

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

실습용 ZIP에서 `mcu/src/control.c`의 `step_position`을 작성한다. 힌트와 참고 구현은 이 페이지 아래의 **직접 설계하기**에서 볼 수 있다. `dt`는 0 이상 149 이하이다. `goal - pos`의 부호를 유지하면서 한 번에 이동하는 거리를 제한한다. `joint_advance`는 이 함수를 호출해 다음 위치를 얻는다. 함수 안에서 전역 시각을 읽을 필요가 없다.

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
bash bare/run.sh
```

## 리셋 벡터에서 첫 UART 출력까지

`bare/memory.ld`는 코드와 상수를 주소 0에서 시작하는 영역에, 변경 가능한 상태를 0x20000000부터 시작하는 RAM에 배치한다. `bare/boot.c`의 벡터 테이블 첫 두 항목은 초기 스택 주소와 리셋 함수 주소다. 리셋 함수가 초기값이 있는 `sample_ms`를 RAM에 복사하고 `axis`가 든 .bss를 0으로 채운다.

```bash
arm-none-eabi-objdump -s -j .vectors bare/build-arm/axis.elf
arm-none-eabi-nm -n bare/build-arm/axis.elf | grep -E 'reset|sample_ms|axis|stack_top'
```

링커가 정한 스택 상단은 0x20010000이다. 덤프에서 첫 네 바이트가 `00 00 01 20`으로 나타나는 이유를 리틀 엔디언 순서로 설명해 보자. 두 번째 워드의 최하위 비트에는 Thumb 상태가 표시된다. [Arm의 Cortex-M3 자료](https://developer.arm.com/Processors/Cortex-M3)에서 코어의 예외 처리 구조를 더 살펴볼 수 있다.

기본 실행에서는 시간, 목표, 위치 순서로 다음 여섯 줄을 출력한다.

```text
0,240,0
20,240,80
40,240,160
60,240,240
80,240,240
100,240,240
```

마지막 출력 후 CPU는 대기한다. 실행 스크립트가 2초 후 QEMU를 종료한다. 여기서 20 ms는 코드로 넣어 준 모형의 시간이다. 다음 단계에서 실제 커널 타이머로 교체한다.

## 새 보드로 넘길 코드

`bare/boot.c`의 명령을 `C 1 -190`으로 바꿔 다시 빌드한다. 세 번째 갱신에서 −190에 도착하면 방향과 마지막 이동량 계산이 모두 동작한다. `mcu/src/control.c`와 `control.h`를 그대로 두고 다음 단계로 넘어간다. MPS2의 주소를 직접 다루는 UART 코드와 리셋 함수는 이 단계에만 남긴다. 이 경계 덕분에 다음 보드에서 제어 규칙을 다시 작성할 필요가 없다.

[다음 단계 · Zephyr RTOS 포팅](zephyr.md)