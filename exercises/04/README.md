# 04 · 주변장치 제어

컴퓨터 안의 숫자와 기기 밖의 전압이나 펄스를 이어 주는 하드웨어를 주변장치라고 한다. 입력을 읽고 보정하는 법, 통신선에서 데이터를 주고받는 법과 타이머로 출력 파형을 만드는 법을 신호의 시간축에서 익힌다.

[심화 이론과 응용 실험](./review.md)

## 핵심 원리

펌웨어가 입력 전압을 일정한 간격으로 읽으면 연속해서 변하는 신호에서 특정 시각의 값만 얻는다. 이렇게 값을 골라 읽는 일을 표본화라고 한다. 한 번 읽은 뒤 다음에 읽기 전에 생겼다가 사라진 변화는 두 기록에 모두 남지 않는다. 한편 측정한 전압을 유한한 단계의 정수로 나타내는 일을 양자화라고 한다. 시간 간격을 줄이면 더 짧은 변화를 볼 수 있고, 같은 전압 범위를 더 많은 단계로 나누면 더 작은 차이를 표현할 수 있다.

### 예시로 이해하기

입력을 0 ms, 5 ms, 10 ms에 읽는다. 1 ms부터 4 ms 직전까지 높아진 신호는 세 번 모두 낮게 기록된다. 같은 3 ms 폭의 신호라도 3 ms부터 6 ms 직전까지 높아지면 5 ms에 한 번 검출된다.

## 기본 실습

내장 편집기에서 실행하거나 Python 3.12 이상으로 각 파일을 따로 실행한다.

### 1. GPIO와 디바운싱

핀의 전압 수준과 논리적 누름 상태를 분리하고 튀는 입력에서 한 번의 누름을 검출한다.

[한 번의 누름에서 여러 에지 제거](./lesson_04-01.py)

가상 active-low 버튼을 1ms마다 읽는다. 같은 수준이 세 번 연속 관측된 순간에만 확정된 상태 변화를 출력한다.

```sh
python lesson_04-01.py
```

예상 출력

```text
5 press
11 release
```

연속 횟수를 1로 바꾸면 1, 2, 3, 7, 8, 9ms에서 상태가 바뀐다. 신속성과 중복 검출의 관계를 비교한다.

stable과 candidate의 비교를 지우면 누르고 있는 동안 같은 사건이 반복된다. 확정 상태와 새 상태가 다른 순간에만 알린다.

### 2. 타이머와 PWM

입력 클럭에서 카운터 주기와 PWM 듀티를 계산하고 주파수와 해상도의 관계를 설명한다.

[세 주파수에서 목표 듀티의 오차 비교](./lesson_04-02.py)

동일한 분주비에서 ARR만 바꾼다. 목표 듀티 33.3%를 가장 가까운 정수 틱으로 표현하고 오차를 비교한다.

```sh
python lesson_04-02.py
```

예상 출력

```text
1000 333 33.3%
10000 33 33.0%
100000 3 30.0%
```

psc를 35로 줄이면 세 출력의 주파수는 두 배가 된다. 비교값과 듀티는 바뀌지 않는다.

카운터의 마지막 값을 주기 틱 수로 쓰면 ARR 9에서 9틱으로 계산한다. 0도 한 틱을 차지하므로 1을 더한다.

### 3. UART 프레이밍

비동기 직렬 통신의 한 프레임을 비트 단위로 복원하고 전송 시간과 유효 처리량을 계산한다.

[비트열에서 한 바이트 복원](./lesson_04-03.py)

가상 UART가 출력한 비트의 시간 순서를 읽고 정지 비트가 깨진 프레임을 거부한다.

```sh
python lesson_04-03.py
```

예상 출력

```text
0011010011 0x96
0011010010 framing
1.389 ms
```

속도를 921600으로 바꾸면 16바이트 전송 시간은 약 0.174ms다. 드라이버 대기 시간은 포함하지 않는다.

데이터 비트를 문자열 그대로 이진수로 읽으면 0x69가 된다. 시간 순서의 첫 데이터 비트에 가중치 1을 적용한다.

### 4. SPI 전송 시점

클럭 극성과 위상으로 표본 에지를 구하고 명령 뒤에 필요한 수신용 클럭 수를 계산한다.

[네 가지 SPI 모드 해석](./lesson_04-04.py)

모드 번호에서 극성과 위상을 분리한다. 마지막에는 한 명령과 6바이트 수신에 걸리는 순수 클럭 시간을 구한다.

```sh
python lesson_04-04.py
```

예상 출력

```text
0 0 rise
1 0 fall
2 1 fall
3 1 rise
7.0 us
```

명령과 응답 사이에 더미 1바이트를 더 넣으면 총 8µs가 된다. 센서 규약에 따라 실제 측정 데이터의 시작 위치도 바뀐다.

유휴 수준만으로 표본 에지를 판단하면 모드 1과 3을 잘못 읽는다. 유휴 상태에서 첫 전환을 찾고 위상을 적용한다.

### 5. I²C 주소와 응답

7비트 주소를 선로 바이트와 구별하고 레지스터 읽기의 ACK와 NACK를 해석한다.

[레지스터 읽기 기록 복원](./lesson_04-05.py)

쓰기 주소, 레지스터, 반복 시작, 읽기 주소와 응답 2바이트를 순서대로 출력한다. 시작과 정지 조건의 추가 시간은 제외한다.

```sh
python lesson_04-05.py
```

예상 출력

```text
S 0xd0 ACK 0x20 ACK Sr 0xd1 ACK
0x12 ACK
0x34 NACK P
112.5 us
```

payload에 0x56을 추가하면 0x34 뒤의 응답은 ACK로 바뀌고 마지막 0x56 뒤에 NACK가 온다. 순수 전송 시간은 135µs다.

주소에 0xD0을 입력하면 7비트 범위 검사가 실패한다. 방향 비트를 이미 포함한 값인지 확인하고 주소 0x68을 입력한다.

### 6. ADC와 DMA 이중 버퍼

표본을 묶어 처리할 때 인터럽트 빈도와 데이터 지연, 덮어쓰기 기한을 함께 계산한다.

[덮어쓰기 전까지 남은 시간](./lesson_04-06.py)

각 구간의 완료 인터럽트부터 처리 종료까지 3,500µs가 걸린다. 다음 구간이 다 차기 전까지 완료해야 한다. 출력은 구간 크기, 여유 시간, 가장 오래된 표본의 예상 나이, 기한 충족 여부다. False이면 덮어쓰기가 가능해 해당 나이의 표본을 실제로 얻었다고 볼 수 없다.

```sh
python lesson_04-06.py
```

예상 출력

```text
16 -1500 5375 False
32 500 7375 True
64 4500 11375 True
```

가장 오래된 표본의 허용 나이를 8ms로 추가하면 32개 구간만 두 조건을 만족한다.

두 구간 전체의 길이를 쓰면 처리 기한을 두 배로 잡게 된다. 구간당 32개라면 실제 여유는 4,000−3,500 = 500µs인데 잘못 계산한 여유는 8,000−3,500 = 4,500µs다. CPU가 첫 구간을 넘겨받은 시점부터 다음 한 구간을 채우는 시간만 센다.

### 7. 두 기준점으로 센서 보정하기

ADC 코드와 기준 전압의 관계를 식으로 만들고, 보정에 쓰지 않은 중간 표본에서 남은 오차를 평가한다.

[보정 기준과 검증 표본 분리](./lesson_04-07.py)

양 끝의 두 점으로 보정하고 중간 세 점으로 오차를 측정한다. 기준점이 뒤집혔을 때와 입력 범위 밖의 값도 검사한다.

```sh
python lesson_04-07.py
```

예상 출력

```text
1226 1005.0 +5.0
2414 1995.0 -5.0
3020 2500.0 +0.0
max mV 5.0
same code
```

두 번째 검증 코드만 2390으로 바꾼다. 보정값은 1,975mV가 되고 최대 절대 잔차는 25mV로 커진다. 두 기준점은 그대로다.

곱하기 전에 기울기를 정수 나눗셈으로 계산하면 5÷6이 0으로 잘려 모든 출력이 500이 된다. 먼저 충분히 넓은 형식으로 곱하고 마지막에 나눈다.

### 8. I²C 풀업과 신호 상승 시간

가상 I²C 버스에서 풀업 저항과 선로 용량이 상승 시간과 낮은 수준의 전류에 미치는 영향을 함께 계산한다.

[용량 증가에 따른 후보 범위 탐색](./lesson_04-08.py)

가상의 세 배선 조건에서 저항 후보가 상승 시간과 전류 한계를 동시에 통과하는지 조사한다. Ω, pF, ns와 mA 사이의 변환에 주의한다.

```sh
python lesson_04-08.py
```

예상 출력

```text
200 967 1770 [1000, 1500]
300 967 1180 [1000]
400 967 885 []
```

후보에 1,100Ω을 추가한다. 300pF에서는 새 후보도 통과하지만 400pF에서는 어떤 저항도 두 경계를 동시에 만족하지 못한다.

저항과 pF 단위 용량을 곱하면 시간 단위가 ps다. 1,000으로 나눠 ns로 변환한다. 반올림은 표시할 때만 적용하고 판정에는 계산한 원래 값을 쓴다.

## 설계 과제 · 유량계의 타이머 캡처 복원

연결 수업  03-05, 04-02

회전 펄스를 인터럽트에서 읽는 순간과 하드웨어가 에지를 기록한 순간 사이에는 지연이 있다. 여기서는 타이머 캡처 값의 차이로 주기를 구한다. 한 번의 카운터 값은 여러 실제 시각을 나타낼 수 있어 독립된 시계로 긴 공백을 먼저 판정한다.

1틱이 1 µs인 8비트 증가 카운터에서 연속 에지 a, b를 읽는다. 별도 감시기가 두 에지 사이의 시간 상한 bound를 µs로 제공한다. 상한이 256 이상이거나 복원 간격이 0 또는 상한 초과이면 "UNKNOWN"을 반환하라. 나머지는 한 바퀴당 pulses개 에지를 기준으로 분당 회전수의 정수부를 반환하라. pulses는 양수다.

[시작 코드와 시험](./design_04.py) · [참조 풀이](./solution_04.py)

함수를 완성하고 `python design_04.py`를 실행한다. 마지막 줄이 6/6 통과인지 확인한다.

### 힌트

초당 1,000,000틱이다. 한 바퀴에 필요한 틱을 먼저 구하면 나눗셈을 마지막 한 번만 할 수 있다.

### 풀이 해설

250에서 14까지의 차는 20틱이다. 실제 시간이 276틱이어도 같은 캡처가 나온다. 상한이 한 주기 미만이어야 복원이 유일하다는 보수적인 규칙을 사용했다.

### 다른 조건에 적용하기

바퀴가 완전히 멈추면 이 함수는 언제 0을 반환할까?

두 번째 에지가 없어 호출 자체가 일어나지 않을 수 있다. 마지막 유효 에지 시각을 별도로 감시해 정지 추정과 센서 단선을 구분할 추가 근거를 찾는다.

## 포트폴리오 · 회전수 복원기와 판정 근거표

### 구현할 내용

solve에 8비트 타이머의 순환 계산을 구현한다. 반환 형식은 유지하고 진단 함수에서 같은 캡처 값, 감시 상한 초과, 한 주기 이상의 상한을 구분한다.

### 비교 실험

캡처 값을 250과 14, 회전당 펄스를 30으로 고정하고 상한을 19, 20, 255, 256 µs로 바꾼다. 복원 간격은 20 µs이며 가운데 두 경우에만 100,000 rpm이 나오는지 확인하고 나머지 두 건의 거부 사유를 기록한다.

### 확장 실습에서 확보할 자료

Zephyr 4.2.0과 NUCLEO-F103RB 보드에서 버튼을 10회 눌렀다 떼며 초기 상태를 제외한 직렬 로그의 누름·해제 횟수와 LED 변화를 입력 안정화 증거로 남긴다.

### 설계 검토 질문

두 캡처만으로 20 µs와 276 µs를 구별할 수 없다면 어떤 독립적인 시간 정보를 추가하겠는가?

[실험 기록 양식](./portfolio.md)

## 확장 실습 · NUCLEO에서 버튼으로 LED 제어하기

Ubuntu 24.04 LTS x86-64 · Python 3.12 · Zephyr v4.2.0 · SDK 0.17.2 · NUCLEO-F103RB와 ST-LINK USB 데이터 케이블

보드의 파란 사용자 버튼 B1과 사용자 LED LD2를 이용해 입력 반전, 접점 안정화와 출력 동작을 관찰한다. 보드가 없을 때에도 빌드와 최종 장치 트리 확인을 할 수 있다.

### 1. Zephyr 4.2 작업 공간 준비

4단원과 5단원이 공유하는 최초 1회 절차다. 새 Ubuntu 터미널에서 실행한다. 이미 같은 버전의 전용 작업 공간과 SDK를 만들었다면 다음 단계로 간다. 저장소와 모듈, Arm 도구를 내려받으므로 인터넷 연결과 충분한 디스크 공간이 필요하다.

```
sudo apt update
sudo apt install git cmake ninja-build gperf ccache dfu-util device-tree-compiler wget python3-dev python3-venv python3-tk xz-utils file make gcc gcc-multilib g++-multilib libsdl2-dev libmagic1 libusb-1.0-0 openocd
cd "$HOME"
python3 -m venv "$HOME/pai-west42"
. "$HOME/pai-west42/bin/activate"
python -m pip install west
west init --mr v4.2.0 "$HOME/pai-z42"
cd "$HOME/pai-z42"
west update
west zephyr-export
west packages pip --install
cd zephyr
cat SDK_VERSION
west sdk install --toolchains arm-zephyr-eabi
```

### 2. 애플리케이션 설정

전용 작업 공간 안에 gpio04 폴더를 만들고 CMakeLists.txt와 prj.conf를 준비한다. 이후 단계는 같은 셸과 폴더에서 실행한다.

완성 파일 [gpio04/CMakeLists.txt](./gpio04/CMakeLists.txt)

완성 파일 [gpio04/prj.conf](./gpio04/prj.conf)

```
. "$HOME/pai-west42/bin/activate"
cd "$HOME/pai-z42"
mkdir -p gpio04/src
cd gpio04
cat > CMakeLists.txt <<'CMAKE'
cmake_minimum_required(VERSION 3.20.0)
find_package(Zephyr REQUIRED)
project(gpio04)
target_sources(app PRIVATE src/main.c)
CMAKE
cat > prj.conf <<'CONF'
CONFIG_PRINTK=y
CONFIG_GPIO=y
CONFIG_SERIAL=y
CONFIG_CONSOLE=y
CONFIG_UART_CONSOLE=y
CONF
```

### 3. 버튼 샘플링 코드 작성

보드의 led0과 sw0 별칭을 사용한다. gpio_pin_get_dt가 활성 극성을 반영한다. 5ms 간격으로 네 번 같은 상태가 나오면 확정한다.

완성 파일 [gpio04/src/main.c](./gpio04/src/main.c)

```
cat > src/main.c <<'C'
#include <zephyr/kernel.h>
#include <zephyr/drivers/gpio.h>
#include <zephyr/sys/printk.h>

static const struct gpio_dt_spec led = GPIO_DT_SPEC_GET(DT_ALIAS(led0), gpios);
static const struct gpio_dt_spec key = GPIO_DT_SPEC_GET(DT_ALIAS(sw0), gpios);

int main(void)
{
    if (!gpio_is_ready_dt(&led) || !gpio_is_ready_dt(&key)) {
        printk("GPIO unavailable\n");
        return 1;
    }
    if (gpio_pin_configure_dt(&led, GPIO_OUTPUT_INACTIVE) ||
        gpio_pin_configure_dt(&key, GPIO_INPUT)) {
        printk("GPIO configuration failed\n");
        return 1;
    }
    int previous = -1, stable = -1, count = 0;
    for (;;) {
        int value = gpio_pin_get_dt(&key);
        if (value < 0) { printk("read error %d\n", value); return 1; }
        if (value != previous) { previous = value; count = 1; }
        else if (count < 4) { ++count; }
        if (count == 4 && stable != value) {
            stable = value;
            if (gpio_pin_set_dt(&led, stable)) {
                printk("write error\n");
                return 1;
            }
            printk("button=%d led=%d\n", stable, stable);
        }
        k_msleep(5);
    }
}
C
```

### 4. 빌드와 핀 확인

NUCLEO-F103RB 정의에서 LD2는 PA5, B1은 PC13이다. 최종 트리의 별칭과 장치 이름을 확인한다. 이 단계에서는 보드에 기록하지 않는다.

```
west build -b nucleo_f103rb -d build .
grep -nE 'led0|sw0|User LD2|user_button' build/zephyr/zephyr.dts
grep '^CONFIG_GPIO=' build/zephyr/.config
```

### 5. 선택 · 보드에 기록

이 명령은 연결한 실습 보드의 기존 펌웨어를 대체한다. 기존 프로그램이 필요하면 재설치할 원본을 먼저 확보한다. 외부 장치를 분리한 실습 보드 한 대만 ST-LINK USB에 연결하고 OpenOCD가 접근 가능한 환경에서 실행한다.

```
west flash -d build -r openocd
```

### 6. 선택 · 직렬 로그 관찰

아래 첫 명령으로 ST-LINK 가상 포트를 식별하고 두 번째 줄의 장치명을 실제 경로로 맞춘다. 버튼을 눌렀다 떼고 Ctrl+]로 종료한다.

```
python -m serial.tools.list_ports -v
python -m serial.tools.miniterm /dev/ttyACM0 115200
```

### 검증 기준

B1을 누르는 동안 LD2가 켜지고 button=1 led=1이 한 번 출력된다. 놓으면 button=0 led=0이 출력된다. 네 표본 사이에는 최소 세 번의 대기 구간이 있다. k_msleep의 실제 간격은 시스템 틱과 스케줄링에 따라 달라진다.

### 문제 해결

보드 이름과 생성된 별칭을 먼저 확인한다. LED가 동작하지만 글자가 없으면 USB 데이터 케이블, 가상 포트 선택과 115200 8N1을 점검한다. WSL2는 별도 USB 연결 설정이 필요하므로 USB 접근이 어려우면 네이티브 Ubuntu에서 기록한다.

[Zephyr의 NUCLEO-F103RB 보드 설명](https://docs.zephyrproject.org/latest/boards/st/nucleo_f103rb/doc/index.html)

## 단원 마무리

전압을 8비트로 읽다가 12비트로 바꾸면 읽는 시각 사이에 지나가는 짧은 펄스도 반드시 검출할 수 있는가?

<details><summary>모범 답안 보기</summary>

같은 입력 범위를 구분하는 단계가 256개에서 4,096개로 늘어난다. 읽는 시각이 그대로라면 펄스를 놓칠 수 있다. 가장 짧은 펄스의 폭을 기준으로 읽는 간격을 줄이거나 신호가 바뀐 순간을 하드웨어에 기록한다.

</details>

여러 주변장치가 제각기 다른 시각에 값을 보내면 어떤 작업부터 처리하고 얼마나 기다려도 되는지 정해야 한다.
