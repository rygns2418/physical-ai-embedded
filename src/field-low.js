window.FIELD[1] = {
  title: '호스트 C 프로그램으로 관절 로그 검사하기',
  env: 'Ubuntu 24.04 LTS x86-64 또는 WSL2의 동일 배포판 · GCC 13 · C11 · 보드 불필요',
  aim: '엔코더 카운트, 목표 각도와 두 시각을 입력으로 받아 명령에 쓸 수 있는 관측을 구별한다. 1단원 첫 실습과 동일한 사례를 C의 정수 연산으로 교차 검증한다.',
  steps: [
    ['도구와 폴더 준비', 'Ubuntu 터미널에서 실행한다. 실습 폴더는 처음에 비어 있어야 한다. 호스트 컴파일러가 생성할 대상과 버전을 기록한다.', `sudo apt update
sudo apt install build-essential binutils python3
mkdir -p "$HOME/pai-lab01"
cd "$HOME/pai-lab01"
gcc -dumpmachine
gcc --version
python3 --version`],
    ['sensor.c 작성', '각도를 0.1° 단위 정수로 표현한다. 한 바퀴가 3,600카운트인 센서라면 카운트와 같은 수치다. 아래 블록을 터미널에 붙여 넣으면 sensor.c가 생성된다.', `cat > sensor.c <<'C'
#include <stdio.h>
#include <stddef.h>
struct sample { int measured_us, applied_us, count; };
int main(void)
{
    const struct sample samples[] = {
        {1000, 1350, 270}, {2000, 2500, 286}, {3000, 3620, 298}
    };
    const int limit_us = 500;
    for (size_t i = 0; i < sizeof samples / sizeof samples[0]; ++i) {
        const struct sample s = samples[i];
        int age = s.applied_us - s.measured_us;
        int error_tenths = 300 - s.count;
        const char *state = age >= 0 && age <= limit_us ? "ok" : "stale";
        printf("%d %+d %s\\n", age, error_tenths, state);
    }
    return 0;
}
C`],
    ['목적 파일과 실행 파일 비교', '호스트용 목적 파일을 만든 뒤 링크한다. 두 헤더의 Type, Machine과 실행 결과를 확인한다.', `gcc -std=c11 -Wall -Wextra -Werror -O0 -g -c sensor.c -o sensor.o
gcc sensor.o -o sensor
LC_ALL=C readelf -h sensor.o sensor | grep -E 'File:|Type:|Machine:'
./sensor`],
    ['기한의 경계 재현', '원본은 보존하고 기한을 499µs로 바꾼 별도 파일을 만든다. 최적화 수준이 달라도 판정 기준은 동일해야 한다.', `sed 's/limit_us = 500/limit_us = 499/' sensor.c > tighter.c
gcc -std=c11 -Wall -Wextra -O2 tighter.c -o tighter
./tighter`]
  ],
  verify: '원래 결과는 350 +30 ok, 500 +14 ok, 620 +2 stale 세 줄이다. 변경 뒤 두 번째 줄만 stale로 바뀐다. sensor.o의 형식은 REL이다. 실행 파일은 링크 옵션에 따라 DYN 또는 EXEC로 표시된다.',
  fix: 'Machine이 기대와 다르면 gcc -dumpmachine과 작업 폴더를 먼저 확인한다. 출력 각도가 파이썬 실습보다 열 배 크게 보이면 단위를 확인한다. +14는 +1.4°다.',
  link: ['GCC의 빌드 단계와 옵션', 'https://gcc.gnu.org/onlinedocs/gcc/Overall-Options.html']
};

{
  const prepareZephyr = ['Zephyr 4.2 작업 공간 준비', '4단원과 5단원이 공유하는 최초 1회 절차다. 새 Ubuntu 터미널에서 실행한다. 이미 같은 버전의 전용 작업 공간과 SDK를 만들었다면 다음 단계로 간다. 저장소와 모듈, Arm 도구를 내려받으므로 인터넷 연결과 충분한 디스크 공간이 필요하다.', `sudo apt update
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
west sdk install --toolchains arm-zephyr-eabi`];
  const project = (folder, config) => `. "$HOME/pai-west42/bin/activate"
cd "$HOME/pai-z42"
mkdir -p ${folder}/src
cd ${folder}
cat > CMakeLists.txt <<'CMAKE'
cmake_minimum_required(VERSION 3.20.0)
find_package(Zephyr REQUIRED)
project(${folder})
target_sources(app PRIVATE src/main.c)
CMAKE
cat > prj.conf <<'CONF'
CONFIG_PRINTK=y
${config}
CONF`;
  window.FIELD[4] = {
    title: 'NUCLEO에서 버튼으로 LED 제어하기',
    env: 'Ubuntu 24.04 LTS x86-64 · Python 3.12 · Zephyr v4.2.0 · SDK 0.17.2 · NUCLEO-F103RB와 ST-LINK USB 데이터 케이블',
    aim: '보드의 파란 사용자 버튼 B1과 사용자 LED LD2를 이용해 입력 반전, 접점 안정화와 출력 동작을 관찰한다. 보드가 없을 때에도 빌드와 최종 장치 트리 확인을 할 수 있다.',
    steps: [
      prepareZephyr,
      ['애플리케이션 설정', '전용 작업 공간 안에 gpio04 폴더를 만들고 CMakeLists.txt와 prj.conf를 준비한다. 이후 단계는 같은 셸과 폴더에서 실행한다.', project('gpio04', 'CONFIG_GPIO=y\nCONFIG_SERIAL=y\nCONFIG_CONSOLE=y\nCONFIG_UART_CONSOLE=y')],
      ['버튼 샘플링 코드 작성', '보드의 led0과 sw0 별칭을 사용한다. gpio_pin_get_dt가 활성 극성을 반영한다. 5ms 간격으로 네 번 같은 상태가 나오면 확정한다.', `cat > src/main.c <<'C'
#include <zephyr/kernel.h>
#include <zephyr/drivers/gpio.h>
#include <zephyr/sys/printk.h>

static const struct gpio_dt_spec led = GPIO_DT_SPEC_GET(DT_ALIAS(led0), gpios);
static const struct gpio_dt_spec key = GPIO_DT_SPEC_GET(DT_ALIAS(sw0), gpios);

int main(void)
{
    if (!gpio_is_ready_dt(&led) || !gpio_is_ready_dt(&key)) {
        printk("GPIO unavailable\\n");
        return 1;
    }
    if (gpio_pin_configure_dt(&led, GPIO_OUTPUT_INACTIVE) ||
        gpio_pin_configure_dt(&key, GPIO_INPUT)) {
        printk("GPIO configuration failed\\n");
        return 1;
    }
    int previous = -1, stable = -1, count = 0;
    for (;;) {
        int value = gpio_pin_get_dt(&key);
        if (value < 0) { printk("read error %d\\n", value); return 1; }
        if (value != previous) { previous = value; count = 1; }
        else if (count < 4) { ++count; }
        if (count == 4 && stable != value) {
            stable = value;
            if (gpio_pin_set_dt(&led, stable)) {
                printk("write error\\n");
                return 1;
            }
            printk("button=%d led=%d\\n", stable, stable);
        }
        k_msleep(5);
    }
}
C`],
      ['빌드와 핀 확인', 'NUCLEO-F103RB 정의에서 LD2는 PA5, B1은 PC13이다. 최종 트리의 별칭과 장치 이름을 확인한다. 이 단계에서는 보드에 기록하지 않는다.', `west build -b nucleo_f103rb -d build .
grep -nE 'led0|sw0|User LD2|user_button' build/zephyr/zephyr.dts
grep '^CONFIG_GPIO=' build/zephyr/.config`],
      ['선택 · 보드에 기록', '이 명령은 연결한 실습 보드의 기존 펌웨어를 대체한다. 기존 프로그램이 필요하면 재설치할 원본을 먼저 확보한다. 외부 장치를 분리한 실습 보드 한 대만 ST-LINK USB에 연결하고 OpenOCD가 접근 가능한 환경에서 실행한다.', `west flash -d build -r openocd`],
      ['선택 · 직렬 로그 관찰', '아래 첫 명령으로 ST-LINK 가상 포트를 식별하고 두 번째 줄의 장치명을 실제 경로로 맞춘다. 버튼을 눌렀다 떼고 Ctrl+]로 종료한다.', `python -m serial.tools.list_ports -v
python -m serial.tools.miniterm /dev/ttyACM0 115200`]
    ],
    verify: 'B1을 누르는 동안 LD2가 켜지고 button=1 led=1이 한 번 출력된다. 놓으면 button=0 led=0이 출력된다. 네 표본 사이에는 최소 세 번의 대기 구간이 있다. k_msleep의 실제 간격은 시스템 틱과 스케줄링에 따라 달라진다.',
    fix: '보드 이름과 생성된 별칭을 먼저 확인한다. LED가 동작하지만 글자가 없으면 USB 데이터 케이블, 가상 포트 선택과 115200 8N1을 점검한다. WSL2는 별도 USB 연결 설정이 필요하므로 USB 접근이 어려우면 네이티브 Ubuntu에서 기록한다.',
    link: ['Zephyr의 NUCLEO-F103RB 보드 설명', 'https://docs.zephyrproject.org/latest/boards/st/nucleo_f103rb/doc/index.html']
  };

  window.FIELD[5] = {
    title: 'QEMU에서 Zephyr 타이머와 큐 연결하기',
    env: 'Ubuntu 24.04 LTS x86-64 또는 WSL2 · Python 3.12 · Zephyr v4.2.0 · SDK 0.17.2 · qemu_cortex_m3',
    aim: '주기 타이머의 만료 함수가 순번을 큐에 넣고 main 스레드가 꺼낸다. 12회로 제한된 생산 실험에서 큐가 가득 차면 어떤 순번이 누락되는지 확인한다.',
    steps: [
      prepareZephyr,
      ['작업 폴더와 틱 설정', 'queue05에 CMakeLists.txt와 prj.conf를 만든다. 초당 1,000틱으로 설정하고 주기 타이머 간격은 1ms로 둔다. 결과를 실제 장비의 시간 보장으로 해석하지 않는다.', project('queue05', 'CONFIG_SYS_CLOCK_TICKS_PER_SEC=1000\nCONFIG_MAIN_STACK_SIZE=1536')],
      ['만료 함수와 소비 스레드 작성', '타이머에서 대기 없이 12개의 항목을 보낸다. 첫 실험에서는 소비를 일부러 늦춰 큐의 수용량을 직접 확인한다. 완료 세마포어로 마지막 송신 시도를 확인한 뒤에만 결과를 출력한다.', `cat > src/main.c <<'C'
#include <zephyr/kernel.h>
#include <zephyr/sys/printk.h>

#define DEPTH 4
#define TOTAL 12
K_MSGQ_DEFINE(samples, sizeof(unsigned int), DEPTH, 4);
K_SEM_DEFINE(done, 0, 1);
static unsigned int number, rejected;

static void on_tick(struct k_timer *timer)
{
    unsigned int item = ++number;
    if (k_msgq_put(&samples, &item, K_NO_WAIT) != 0) { ++rejected; }
    if (item == TOTAL) {
        k_timer_stop(timer);
        k_sem_give(&done);
    }
}
K_TIMER_DEFINE(source, on_tick, NULL);

int main(void)
{
    unsigned int item, received = 0;
    k_timer_start(&source, K_MSEC(1), K_MSEC(1));
    if (k_sem_take(&done, K_SECONDS(1)) != 0) {
        printk("timer timeout\\n");
        return 1;
    }
    while (k_msgq_get(&samples, &item, K_NO_WAIT) == 0) {
        printk("seq=%u\\n", item);
        ++received;
    }
    printk("sent=%u kept=%u dropped=%u\\n", number, received, rejected);
    return 0;
}
C`],
      ['게스트 빌드와 실행', '큐 용량은 4개다. 마지막 로그를 확인한 후 QEMU에서 Ctrl+A를 누르고 이어서 X를 눌러 종료한다. Zephyr의 main이 반환한 뒤에도 유휴 스레드는 남을 수 있다.', `west build -b qemu_cortex_m3 -d build .
west build -d build -t run`],
      ['용량을 늘려 대조', '같은 폴더에서 큐 길이를 12개로 변경한다. 타이머 횟수와 소비 시작 시점은 그대로 둔다.', `sed -i 's/^#define DEPTH 4$/#define DEPTH 12/' src/main.c
west build -d build
west build -d build -t run`]
    ],
    verify: '첫 실행은 seq=1부터 seq=4까지 남고 sent=12 kept=4 dropped=8이 나온다. 두 번째 실행에서는 sent=12 kept=12 dropped=0이 된다. 두 경우 모두 kept와 dropped의 합이 12여야 한다.',
    fix: 'QEMU를 찾지 못하면 west sdk list와 SDK 호스트 도구 설치 상태를 확인한다. timer timeout이 보이면 실제 빌드의 틱 설정과 타이머 시작 지점을 확인한다. 메시지 전송에서 대기를 허용하면 ISR 사용 조건에 맞지 않는다.',
    link: ['Zephyr의 QEMU Cortex-M3 실행 예제', 'https://docs.zephyrproject.org/latest/boards/qemu/cortex_m3/doc/index.html']
  };
}
