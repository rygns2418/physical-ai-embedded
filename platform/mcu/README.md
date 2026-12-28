# 가상 관절 하나로 익히는 Zephyr 포팅과 시간 검증

상위 컴퓨터가 "목표 1,200"을 한 번 보내고 멈췄다. MCU는 어디까지 움직였다고 보고해야 할까? 응답의 목표는 1,000 mrad, 첫 위치는 0 mrad, 이후 유지할 위치는 596 mrad다. 세 값이 모두 옳은 이유를 상태 전이와 시간 기록으로 검증한다.

이 실습에서 움직이는 대상은 **메모리에 있는 정수 변수 하나**다. 실물 보드에서도 모터, PWM, 전력단을 사용하지 않는다. 통신 중단에 따른 HOLD는 모형의 위치 갱신을 멈추는 정책이다. 하드웨어 워치독, 비상 정지 회로, 기계의 정지 거리에는 별도 설계와 검증이 필요하다.

## 1. 어디까지 확인할 수 있는가

| 경로 | 필요한 환경 | 확인할 증거 |
|---|---|---|
| 호스트 C | C11 컴파일러 | 가상 시각을 주입한 상태 전이, 수신 파서, 출력 문자열 |
| QEMU | Ubuntu 24.04 또는 WSL2, Python 3.12, Zephyr 4.2.0, Arm 도구와 qemu-system-arm | Cortex-M3용 ELF, Zephyr 타이머, UART 바이트 경로와 상태 응답 |
| 실물 | 위 빌드 환경, NUCLEO-F103RB, ST-LINK USB 데이터 케이블, OpenOCD | 실제 보드 초기화, USART2와 가상 COM 포트, 왕복 시간 분포와 통신 단절 후 응답 |

같은 C 파일을 유지하면서 QEMU의 UART0과 NUCLEO의 USART2로 앱을 이식한다. 두 보드 모두 Zephyr가 이미 지원한다. `boards/*.overlay`는 앱이 요구하는 배선을 지정한다. 새 PCB의 클럭과 메모리, 전원, 디버그 회로를 처음부터 기동하는 보드 지원 패키지(BSP) 개발은 마지막 절에서 별도 과제로 구분한다.

### 설계 원칙과 파일

- [src/control.c](src/control.c)와 [헤더](src/control.h)는 RTOS에 의존하지 않는다. 입력 한 바이트씩을 조립하는 부분, 시간에 따른 움직임, 명령 수용, 응답 인코딩을 분리했다.
- [src/main.c](src/main.c)는 Zephyr에 현재 시각과 직렬 통신을 요청한다. 동일한 상태를 만지는 부분에서만 인터럽트를 잠시 막는다. 두 대상이 모두 단일 코어라는 조건을 빌드 때 확인한다.
- [prj.conf](prj.conf)는 앱이 사용하는 기능을, [두 오버레이](boards)는 대상별 장치 연결을 정한다. [CMakeLists.txt](CMakeLists.txt)는 두 C 파일을 앱에 포함한다.
- [tests/host.c](tests/host.c)는 오차 없는 가상 시각으로, [tests/probe.py](tests/probe.py)는 실제 실행 중인 대상의 직렬 포트로 시험한다.

## 2. 먼저 시간에 대한 약속을 고정한다

통신 설정은 **115200 baud, 8N1, 흐름 제어 없음, ASCII, LF 한 바이트로 종료**다. 부팅할 때 MCU가 `READY MCU` 한 줄을 보낸다. 신규 세션은 MCU 재부팅으로 시작한다. 첫 명령 전에는 시간이 흘러도 다른 응답이 없다.

| 방향 | 줄 형식 | 의미 |
|---|---|---|
| 상위 컴퓨터 → MCU | `C <seq> <target>` | 순번과 목표 위치(mrad) |
| MCU → 상위 컴퓨터 | `S <seq> <applied> <pos> <tick> OK` | 채택한 목표, 처리 시점의 위치, 부팅부터 지난 ms |
| MCU → 상위 컴퓨터 | `S <seq> <applied> <pos> <tick> LIMIT` | 목표가 ±1,000 mrad를 넘어 가까운 한계로 제한됐다 |
| MCU → 상위 컴퓨터 | `E <seq> STALE` | 마지막으로 수용한 순번 이하라서 거부했다 |
| MCU → 상위 컴퓨터 | `E 0 FORMAT` | 문법, 길이 또는 순번 범위가 잘못됐다 |
| MCU → 상위 컴퓨터 | `S <seq> <pos> <pos> <tick> HOLD` | 새 목표가 끊겨 현재 위치를 목표로 다시 설정했다 |

순번은 1~2,147,483,647의 십진 숫자열이다. 번호가 건너뛰어도 더 크면 수용한다. 최댓값 이후에는 새 세션을 시작한다. 목표는 부호를 생략할 수 있는 십진 정수다. 필드 사이에 공백을 한 칸씩 쓴다. LF 앞의 본문은 최대 63바이트로 정했다. CR, 널 문자, 소수점과 끝에 붙는 쓰레기 문자는 거부한다. 과도하게 긴 줄은 다음 LF까지 버려 뒷부분이 새 명령이 되는 일을 막는다. 자리수가 긴 목표는 한계를 넘었다는 사실만 보존하며 문법은 끝까지 검사한다.

### 움직임과 만료를 손으로 계산하기

위치가 0인 상태에서 시각 1,000 ms에 `C 1 1400`을 보낸다. 즉시 나오는 `LIMIT`은 명령을 채택한 결과다. 아직 위치는 0이다. 매 1 ms마다 목표 쪽으로 최대 4 mrad를 이동하되 남은 거리가 작으면 그만큼만 이동한다. 4 mrad/ms는 4 rad/s다.

마지막 수용 이후 나이가 1~149 ms일 때 총 149번 움직인다. 150 ms가 된 시점에는 만료 검사를 먼저 적용해 149 × 4 = 596 mrad에서 멈춘다. 이때 한 번만 HOLD를 보낸다. 1,040 ms에 같은 순번이 도착해도, 1,149 ms에 문법 오류가 들어와도 만료 시각은 그대로다. 수용할 수 있는 새 명령이 정확히 150 ms에 도착하면 이전 주기의 HOLD와 새 응답을 순서대로 보낸다.

시간이 건너뛰면 `joint_advance`는 마지막 갱신에서부터 149 ms 경계까지 유효했던 간격만 누적한다. 따라서 중간에 호출이 늦어져도 596이라는 동일한 위치가 나올 수 있다. 로그의 tick은 소프트웨어가 사건을 처리한 시각이다. 위치가 맞는다는 사실만으로 모든 타이머 콜백이 정시에 실행되었다고 판단할 수 없다.

### 호스트 회귀 시험

모든 명령은 이 README가 있는 `platform/mcu` 폴더에서 시작한다. 호스트 시험은 Zephyr 설치 전에도 실행할 수 있다.

```sh
cc -std=c11 -Wall -Wextra -Werror -Isrc src/control.c tests/host.c -o control_test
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

Windows에서도 Visual Studio의 x64 개발자 명령 프롬프트에서 실행할 수 있다.

```bat
cl /nologo /std:c11 /utf-8 /W4 /WX /Isrc src\control.c tests\host.c /Fe:control_test.exe
control_test.exe
```

## 3. Zephyr 4.2.0 작업 공간 준비

4·5단원 확장 실습에서 만든 `pai-z42`와 `pai-west42`가 있으면 재사용한다. 아래 명령은 빈 경로에 처음 설치할 때만 사용한다. Ubuntu 24.04 x86-64 환경과 인터넷 연결이 필요하다. 실물 USB를 사용하려면 장치 접근 권한이 있는 Linux 환경을 준비한다.

```sh
sudo apt update
sudo apt install git cmake ninja-build gperf ccache dfu-util device-tree-compiler wget \
  python3-dev python3-venv python3-tk xz-utils file make gcc gcc-multilib \
  g++-multilib libsdl2-dev libmagic1 libusb-1.0-0 openocd qemu-system-arm
python3 -m venv "$HOME/pai-west42"
. "$HOME/pai-west42/bin/activate"
python -m pip install west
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
qemu-system-arm --version
```

## 4. 가상 보드로 먼저 이식한다

```sh
west build -p always -b qemu_cortex_m3 -d build-qemu .
grep -nE 'joint-uart|zephyr,console|current-speed' build-qemu/zephyr/zephyr.dts
grep -E 'CONFIG_(SERIAL|CONSOLE|UART_CONSOLE|BOOT_BANNER|SYS_CLOCK_TICKS_PER_SEC|PRINTK|LOG)(=| is not set)' build-qemu/zephyr/.config
python3 tests/probe.py --elf build-qemu/zephyr/zephyr.elf
```

`-p always`는 해당 빌드 폴더의 이전 빌드 결과를 정리한다. 전용 출력 경로만 지정한다. QEMU가 설치돼 있지 않으면 위 설치 명령의 `qemu-system-arm` 패키지를 확인한다. Python 시험기는 표준 라이브러리로 QEMU를 열고 닫는다. `-O` 옵션은 쓰지 않는다.

아래는 **예시 기록**이다. TX는 시험기가 보낸 내용이고 RX는 MCU가 보낸 줄이다. 앞의 방향 표시는 통신에 포함되지 않는다. 시작 시각과 각 왕복 시간은 환경에 따라 달라지며 여기서는 왕복 시간 행을 생략했다.

```text
RX READY MCU
TX C 1 1200
RX S 1 1000 0 100 LIMIT
TX C 1 -50
RX E 1 STALE
TX C 2 7x
RX E 0 FORMAT
RX S 1 596 596 250 HOLD
first_hold_ms=150
TX C 2 590
RX S 2 590 596 460 OK
RX S 2 590 590 610 HOLD
second_hold_ms=150
probe OK
```

시험기가 의도적으로 명령을 끊는 동안 MCU는 계속 실행한다. 두 번째 명령은 거리가 6 mrad이므로 첫 틱에 4, 다음 틱에 2만큼 이동해 목표에 도착한다. 목표 도달 후에도 명령의 유효기간은 끝난다. 두 번째 HOLD가 그 증거다. 응답이 오기 전에는 다음 요청을 보내지 않는다.

수동 관찰에는 `west build -d build-qemu -t run`도 쓸 수 있다. 터미널이 Enter를 CR로 보낸다면 LF를 입력하는 Ctrl+J를 쓴다. 입력 문자가 화면에 다시 표시되지 않아도 정상이다. Ctrl+A를 누르고 이어서 X를 누르면 종료된다. 자동화에서는 아래와 같이 QEMU 모니터를 분리한다. QEMU가 표준 오류로 출력하는 진단 문구는 프로토콜에 합치지 않는다.

```sh
qemu-system-arm -machine lm3s6965evb -cpu cortex-m3 -display none \
  -monitor none -serial stdio -kernel build-qemu/zephyr/zephyr.elf
```

## 5. 보드별 오버레이와 Kconfig를 분리해 본다

**첫째, 물리 경로를 찾는다.** `qemu_cortex_m3`의 기본 콘솔은 `uart0`이다. NUCLEO-F103RB에서는 `usart2`의 PA2가 TX, PA3가 RX이며 기본 배선에서 ST-LINK의 가상 COM 포트와 연결된다. 앱은 `DT_ALIAS(joint_uart)`만 참조한다. 장치 트리의 `joint-uart`가 C 매크로에서는 밑줄로 바뀐다.

**둘째, 오버레이를 직접 작성한다.** 아래 내용을 `port-test.overlay`로 저장해 QEMU에서 시험한다. 이 파일은 보드 정의 위에 마지막으로 덧붙는 보정 사항이다. 원본 보드 DTS를 수정할 필요가 없다.

```dts
/ {
    aliases {
        joint-uart = &uart0;
    };
};

&uart0 {
    status = "okay";
    current-speed = <115200>;
    data-bits = <8>;
    parity = "none";
    stop-bits = "1";
    /delete-property/ hw-flow-control;
};
```

```sh
west build -p always -b qemu_cortex_m3 -d build-port . -- \
  -DDTC_OVERLAY_FILE=port-test.overlay
python3 tests/probe.py --elf build-port/zephyr/zephyr.elf
```

`DTC_OVERLAY_FILE`을 명시하지 않으면 이 프로젝트에서는 `boards/<보드명>.overlay`가 자동 선택된다. 새 파일의 115200만 57600으로 바꾸고 위 빌드를 다시 실행해 `Expected 115200 baud` 검사가 실패하는지 확인한다. 실패한 경우 기존 ELF를 실행하지 않는다. 값을 복구해 재빌드하고 결과를 보존한다. 이 실험은 잘못된 속도 합의를 컴파일 단계에서 잡는 방법을 보여 준다.

**셋째, 장치와 기능을 따로 확인한다.** `zephyr.dts`에서 별칭, 장치의 `status`, 전송 속도와 핀을 확인한다. `.config`에서는 `CONFIG_SERIAL=y`와 `CONFIG_SYS_CLOCK_TICKS_PER_SEC=1000`을 찾는다. 시스템 로그와 부팅 배너, 콘솔 출력을 꺼서 UART를 프로토콜이 독점한다. 콘솔 설정을 꺼도 DTS의 기본 콘솔 장치 자체가 없어지는 것은 아니다. 드라이버가 실제 초기화에 성공했는지는 실행 중 `device_is_ready`가 판단한다.

**넷째, C 코드 변경 없이 실물 대상으로 빌드한다.**

```sh
west build -p always -b nucleo_f103rb -d build-nucleo .
grep -nE 'joint-uart|zephyr,console|usart2|current-speed|pinctrl-0' build-nucleo/zephyr/zephyr.dts
grep -E '^CONFIG_(SERIAL|UART_STM32|SYS_CLOCK_TICKS_PER_SEC)=' build-nucleo/zephyr/.config
west build -d build-nucleo -t ram_report
```

빌드 로그에서 선택한 오버레이의 전체 경로도 확인한다. 여기까지는 기판 없이 수행할 수 있다. 실제 사용할 RAM의 여유를 설명하려면 링크 시 정적 사용량에 더해 호출 스택 최댓값과 인터럽트 중첩도 검토한다.

## 6. 선택 실습으로 NUCLEO의 직렬 경로를 확인한다

`west flash`는 대상 보드 프로그램을 대체한다. 기존 이미지가 필요하면 먼저 재설치 가능한 원본을 확보한다. 외부 구동 회로나 실드를 분리한 전용 실습 보드 한 대만 ST-LINK USB에 연결한다. Linux에서 디버거와 직렬 포트의 접근 권한이 필요하다. WSL2를 쓴다면 USB 장치를 게스트가 인식하는지 확인한다.

```sh
west flash -d build-nucleo -r openocd
ls -l /dev/serial/by-id/
python3 tests/probe.py --serial /dev/ttyACM0
```

장치 이름은 실제 ST-LINK 가상 포트에 맞춘다. 다른 직렬 모니터와 통합 프로그램을 모두 종료한다. 시험기가 리셋을 요청하면 사용자 버튼이 아니라 **RESET**을 한 번 누른다. 부팅마다 순번 기준이 초기화되므로 시험 중에는 리셋하지 않는다. 테스트 뒤에는 실험 일시, 기판 모델과 리비전, 빌드 ID, 실제 장치 이름, 출력 전문을 함께 남긴다.

## 7. 제어 주기와 통신 지연을 분리해 측정한다

`k_timer`의 만료 함수는 시스템 시계 인터럽트 문맥에서 실행된다. 1 ms마다 관절 위치와 만료 여부만 확인하고 출력이 필요하면 작은 상태 사본을 남긴다. 주 스레드는 UART에서 한 바이트씩 읽으며, 명령을 완성한 순간에도 현재 시각까지 상태를 전진시킨다. 인터럽트 잠금은 시간 및 명령 처리와 스냅숏 복사에 한정한다. 문자열 변환과 UART 송신은 잠금을 푼 뒤 한다.

`uart_poll_in`은 수신한 바이트가 없으면 바로 돌아온다. 이 실습은 입력 누락을 줄이기 위해 주 스레드가 계속 폴링하므로 유휴 상태의 소비 전력을 평가하기에는 부적합하다. `uart_poll_out`은 송신을 기다릴 수 있다. 8N1에서는 문자 한 개마다 10비트가 필요하므로 115200 baud로 30바이트를 보내는 데 약 2.60 ms가 든다. 이 링크로 1 ms마다 30바이트 응답을 내보내면 전송 시간만으로도 주기를 넘는다. 그래서 내부 갱신 빈도와 외부 명령·응답 빈도를 구분한다.

| 기록할 값 | 계산과 판정 | 설명할 한계 |
|---|---|---|
| 명령 유효기간 | HOLD tick에서 마지막 OK 또는 LIMIT tick을 뺀다. 150 ms 미만은 실패이며 초과분은 따로 기록한다. | 커널 시간 기준이다. 호스트 관측 시간과 원점이 다르다. |
| 응답 지연 | `probe.py`의 `host_rtt_us`를 명령 종류별로 모아 반복 횟수, 중앙값, 최댓값을 보고한다. | 호스트 스케줄링, 직렬 전송, 버퍼링과 줄 해석까지 포함한다. |
| 경계와 복구 | 첫 HOLD에서 위치 596, 두 번째에서 590, 중복·형식 오류 각각 1건을 확인한다. | 시연 로그는 모터의 추종 오차 측정값이 아니다. |

추가 실험으로 `on_tick`에서 `k_cycle_get_32()`를 읽어 연속 차이를 부호 없는 정수로 계산한다. 첫 표본을 버리고 1,000개 간격의 최소·최대와 개수를 RAM에 누적한 뒤 디버거로 읽는다. 해당 시계가 안정적이고 한 간격이 한 바퀴보다 짧은지 확인하고 `k_cyc_to_us_floor32`로 단위를 변환한다. 인터럽트 안에서 출력하지 않는다. QEMU 시간은 호스트 부하와 실행 옵션에 영향을 받는다. 실물에서 계측 코드를 넣기 전후의 차이와 한정된 관측 횟수를 밝힌다.

### 이상 증상에서 원인 좁히기

| 관측 | 먼저 비교할 근거 |
|---|---|
| 빌드 중 alias 또는 장치 심벌 오류 | 선택한 보드, 오버레이 경로, 최종 DTS의 노드 활성화, 드라이버 설정 순으로 확인한다. |
| READY가 없다 | 올바른 ELF와 가상 UART인지, 보드 리셋 전에 포트를 열었는지, 드라이버 초기화에 성공했는지 확인한다. |
| 정상 명령도 FORMAT | 송신 바이트를 16진수로 기록한다. 마지막이 0A여야 하며 0D 0A는 이 규약에서 거부된다. |
| 응답 중간에 다른 문장이 보인다 | 콘솔·로깅과 QEMU 표준 오류 병합 여부, 직렬 포트를 점유하는 다른 프로세스를 확인한다. |
| STALE 뒤 예상보다 일찍 HOLD | 거부된 패킷이 갱신 기준이 될 수 없다. 마지막 수용 순번과 두 tick의 차이를 재계산한다. |
| QEMU는 통과하지만 기판에서 전송 누락 | 바이트 간격, 응답 전 연속 송신 여부, VCP 경로와 오버런을 점검한다. 지속 스트림에는 인터럽트 수신과 링 버퍼, 누락 계수와 처리량 시험을 추가한다. |

## 8. 실제 신규 보드 포팅으로 확장하는 순서

같은 MCU를 사용한 별도 PCB라면 먼저 회로도에서 발진기, 전원, UART 핀과 디버거 연결을 확인한다. 기존 보드 이름을 그대로 썼을 때 맞지 않는 값부터 표로 만든다. Zephyr 4.2의 하드웨어 모델에 맞춰 별도의 보드 루트 아래 `boards/<vendor>/<board>/`를 만들고 `board.yml`에 보드와 SoC 관계를 적는다. 대상 DTS와 핀 설정, 보드별 Kconfig와 기본 설정을 검토한다. 플래시·디버거 연동은 해당 도구를 지정하는 `board.cmake`와 실제 연결 조건을 대조한다.

처음에는 빌드가 선택한 SoC와 메모리 크기, 리셋 후 진입점부터 검증한다. 이후 시계와 UART 출력, 수신, 주기 타이머, 프로토콜 순으로 하나씩 붙인다. 실습 제출물에는 새 보드에 필요하지만 아직 확인하지 못한 항목도 적는다. 지원되지 않는 SoC라면 코어, 인터럽트, 시계와 드라이버 지원 범위까지 별도로 판단해야 한다.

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
