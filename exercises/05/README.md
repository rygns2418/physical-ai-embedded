# 05 · 실시간 운영체제

센서 읽기와 출력 갱신, 통신이 하나의 프로세서를 공유하면 작업마다 실행을 기다리는 시간이 생긴다. 실시간 운영체제가 실행 순서를 정하고 작업 사이에 데이터를 전달하는 방식을 익히며, 바쁜 순간에도 각 작업이 기한을 지키는지 검토한다.

[심화 이론과 응용 실험](./review.md)

## 핵심 원리

실시간 시스템에서는 계산한 값과 함께 그 결과가 필요한 시각을 정한다. 작업이 실행할 준비를 마친 순간부터 끝날 때까지 걸리는 시간을 응답 시간이라고 한다. 여기에는 직접 계산한 시간과 실행 순서를 기다린 시간, 다른 작업이 끼어들어 멈춘 시간이 모두 들어간다. 운영체제에서 다음에 실행할 작업을 고르는 기능을 스케줄러라고 한다. 실행 순서에 따라 대기가 달라지므로 평균 계산 시간이 짧아도 가장 늦은 응답을 따로 살펴야 한다.

### 예시로 이해하기

출력 갱신 작업은 준비된 뒤 5 ms 안에 끝나야 한다. 실행 전 2 ms를 기다리고 계산에 총 2 ms를 쓰며, 도중에 다른 작업이 1.5 ms 동안 끼어든다. 응답 시간은 5.5 ms가 되어 기한을 0.5 ms 넘긴다.

## 기본 실습

내장 편집기에서 실행하거나 Python 3.12 이상으로 각 파일을 따로 실행한다.

### 1. 스레드와 스케줄러

준비 상태와 대기 상태를 구별하고 선점 시점과 재개 시점을 시간축에 그린다.

[준비된 작업만 선택하는 스케줄러](./lesson_05-01.py)

한 틱마다 준비된 작업 중 가장 작은 우선순위 번호를 고른다. L은 로그 기록, S는 센서 읽기, C는 제어 계산이다. 각 배열은 시작 가능 시각, 우선순위 번호, 남은 실행 틱 순이다. 동점과 실행 도중 대기는 제외한다.

```sh
python lesson_05-01.py
```

예상 출력

```text
LSCCSLLL-
```

C의 우선순위 번호를 4로 바꾸면 S가 먼저 끝나고 LSSCCLLL-가 된다.

시작 시각 조건을 빼면 시각 0에 아직 입력이 없는 C가 실행된다. 우선순위를 비교하기 전에 준비 집합을 만든다.

### 2. 주기와 마감 시각

작업의 준비, 시작, 종료를 구분하고 고정 기준 주기와 상대 지연 방식의 차이를 계산한다.

[장기 위상 밀림과 일시적 초과](./lesson_05-02.py)

절대 주기 방식에서 밀린 작업을 순서대로 실행한다. 한 차례 긴 계산이 다음 작업의 시작에 미치는 영향과 상대 지연 기준의 시작을 나란히 읽는다.

```sh
python lesson_05-02.py
```

예상 출력

```text
0 0 0 800
1 1000 1200 -200
2 2200 3400 500
3 3000 4700 800
```

두 번째 비용을 800으로 줄이면 절대 주기 방식에서 다음 작업이 2,000µs에 제때 시작한다.

마감 시각을 start + period로 잡으면 늦어진 시작만큼 기한도 늘어나 버린다. 원래의 release에서 계산해야 한다.

### 3. 동기화와 우선순위 역전

공유 자원 때문에 실행 순서가 바뀌는 과정을 설명하고 우선순위 상속의 효과를 측정한다.

[잠금 해제까지의 시간선](./lesson_05-03.py)

H가 잠금을 기다리기 시작한 시점부터 추적한다. 단일 코어에서 L과 M이 모두 준비됐고 다른 작업은 없다고 가정한다.

```sh
python lesson_05-03.py
```

예상 출력

```text
False MMMMMLLL 8
True LLL 3
```

M의 실행량을 20으로 늘리면 상속이 없는 경우의 대기는 23틱이다. 상속이 있는 경우는 여전히 3틱이다.

L이 잠금을 쥔 동안 스스로 입출력 대기에 빠진다면 이 모형처럼 실행 후보에 둘 수 없다. 준비 상태를 따로 기록하거나 대기 작업을 임계 구역 밖으로 옮긴다.

### 4. ISR과 메시지 큐

인터럽트에서 처리할 일과 스레드로 넘길 일을 나누고 큐 포화 시 손실을 계측한다.

[가득 찬 큐에서 새 항목 거부](./lesson_05-04.py)

한 틱에 한 개씩 넣고 홀수 틱 끝에 하나씩 꺼낸다. 용량은 3개다. 같은 틱에 생산을 먼저 수행한다.

```sh
python lesson_05-04.py
```

예상 출력

```text
[0, 1, 2, 3] [5, 7] [4, 6]
```

용량을 5개로 늘리면 8틱 동안 손실은 없지만 큐에는 4개가 남는다. 실행 시간을 늘려 지속 부하에서의 차이를 확인한다.

deque(maxlen=3)에 조건 없이 추가하면 가장 오래된 항목이 조용히 사라진다. 예제의 신규 거부 정책을 지키려면 추가 전 길이를 검사한다.

### 5. Zephyr 설정과 빌드

장치 기술, 소프트웨어 설정과 실제 초기화 성공을 구별하고 확인할 산출물을 고른다.

[장치가 보이지 않는 단계 찾기](./lesson_05-05.py)

실제 빌드 시스템의 세 검사 지점만 논리 모형으로 나타낸다. 처음 실패하는 단계에 대응하는 조사 대상을 찾는다.

```sh
python lesson_05-05.py
```

예상 출력

```text
zephyr.dts
.config
device init
ready
```

첫 사례를 (0,0,0)으로 바꾼다. 최초 원인을 고쳐도 뒤의 문제가 남을 수 있으므로 모든 실패 목록도 출력해 본다.

오버레이를 바꾸었는데 최종 트리에 이전 설정이 남으면 대상 보드와 빌드 폴더, 적용된 오버레이 경로를 확인한다. 서술한 파일명은 기본 단일 이미지 기준이다.

### 6. 통신 감시와 워치독

마지막 유효 명령의 나이와 프로그램 진행 여부를 따로 감시하고 경계 시각의 동작을 테스트한다.

[시간을 움직이는 메시지 감시기](./lesson_05-06.py)

가상 시계에서 정상 명령, 손상된 패킷, 무수신과 복구를 차례로 입력한다. 같은 사건에 시간 제한 두 개를 적용한다. X는 만료, 점은 유효 상태다. 여기서는 통신 기한만 검사하고 하드웨어 워치독의 재시작 과정은 다루지 않는다.

```sh
python lesson_05-06.py
```

예상 출력

```text
50 ..XXX.
100 ....X.
```

49ms의 패킷을 good으로 바꾸면 50ms 기준에서도 51ms까지 정상이다. 100ms에는 새 명령의 나이가 51ms가 되어 만료된다.

비교를 >로 바꾸면 정확히 50ms인 사건에서 판정이 달라진다. 경계 직전·경계·경계 직후를 한 묶음으로 검사한다.

### 7. 고정 우선순위의 최악 응답 시간

상위 작업이 끼어드는 횟수를 반복 계산해 하위 작업의 기한 충족 여부를 판정하고, 분석이 성립하는 조건을 명시한다.

[올림 횟수가 바뀌는 경계 추적](./lesson_05-07.py)

시간은 정수 ms다. 가장 낮은 우선순위 작업 하나를 검사하며 기한과 같으면 성공으로 판정한다. 출력의 마지막 값이 기한을 넘으면 처음 초과한 후보까지만 기록한다.

```sh
python lesson_05-07.py
```

예상 출력

```text
3 10 [3, 6, 9, 10] True
3 9 [3, 6, 9, 10] False
2 9 [2, 5, 6, 8] True
```

마지막 사례의 기한을 8ms로 줄인 뒤 7ms로 더 줄인다. 같은 실행 시간과 주기에서도 8ms까지는 통과하고 7ms에서는 실패한다.

횟수 계산을 r // t로 바꾸면 첫 구간 3ms에서 상위 작업이 한 번도 도착하지 않았다고 나온다. 시각 0의 동시 도착을 포함하고 구간의 오른쪽 끝은 제외해야 한다.

### 8. 알림 횟수와 데이터 보존

이진 세마포어, 계수 세마포어와 메시지 큐가 각각 어떤 정보를 남기는지 비교하고 제품 요구에 맞는 동기화 방식을 선택한다.

[개수를 보존하고 데이터는 잃는 사례](./lesson_05-08.py)

A는 새 순번 발생, W는 소비자의 대기 없는 읽기 시도다. 같은 사건 기록을 세 가지 상한으로 재생한다. 합쳐진 알림과 읽어 온 순번을 구분한다.

```sh
python lesson_05-08.py
```

예상 출력

```text
1 ([3, 4], 2, 3)
2 ([3, 4, 4], 1, 2)
4 ([3, 4, 4, 4], 0, 1)
```

사건 순서를 AWAWAWAW로 바꾸면 상한 1에서도 [1, 2, 3, 4]가 보인다. 평균 도착 개수가 같아도 몰리는 정도에 따라 보존되는 정보가 달라진다.

merged가 0이면 모든 표본을 읽었다고 판단해 본다. 상한 4의 결과에는 순번 1과 2가 없다. 손실 없는 기록이 목표라면 기대 순번열과 실제 순번열까지 비교한다.

## 설계 과제 · 진동 기록기의 과부하 정책

연결 수업  05-02, 05-04

센서 쪽에서는 매 표본을 보냈어도 소비자는 이미 오래된 값만 읽을 수 있다. 대기열의 가득 참, 지연 초과, 실제 전달을 별도 수로 남기면 버퍼 용량을 늘렸을 때 어떤 문제가 달라졌는지 알 수 있다.

events에는 시간순 (ms, 동작)이 들어온다. +는 넣기, -는 최대 한 건 꺼내기다. 용량 cap에 도달하면 새 입력을 버린다. 꺼낼 때 나이가 ttl을 넘으면 폐기하고 해당 차례는 끝낸다. 같은 시각에는 목록 순서를 지킨다. (전달한 표본의 생성 시각 목록, 가득 차 거부한 수, 만료 수)를 반환하라.

[시작 코드와 시험](./design_05.py) · [참조 풀이](./solution_05.py)

함수를 완성하고 `python design_05.py`를 실행한다. 마지막 줄이 6/6 통과인지 확인한다.

### 힌트

꺼낸 표본이 만료되어도 큐에서는 제거한다. 거부한 입력은 큐에 넣지 않는다.

### 풀이 해설

혼합 사례에서 2ms 입력은 거부된다. 3ms의 첫 소비는 0ms 표본을 폐기하고 두 번째 소비는 1ms 표본을 전달한다. 거부 횟수만으로는 소비자가 실제로 받은 양을 알 수 없다.

### 다른 조건에 적용하기

제어판에 가장 최근 진동 크기만 그린다면 어떤 정책과 비교할까?

한 칸짜리 최신값 덮어쓰기를 비교한다. 화면에 표시할 때의 나이와 덮어쓴 수를 따로 기록한다. 모든 이력이 필요한 원인 분석용 저장 경로는 분리한다.

## 포트폴리오 · 센서 큐 과부하 비교 보고서

### 구현할 내용

solve로 큐 포화에 따른 거부와 기한 만료를 구분한다. 각 표본의 생성 시각과 처리 결과를 추적하고 큐를 비운 뒤 전달·거부·만료 건수의 합이 입력 수와 같은지 검사한다.

### 비교 실험

0~11 ms에 1 ms마다 한 건씩 넣고 12 ms에 12번 꺼내며 ttl은 4 ms로 둔다. 용량 4와 12에서 전달·거부·만료 건수가 각각 (0, 8, 4)와 (4, 0, 8)인지 기록한다.

### 확장 실습에서 확보할 자료

Zephyr 4.2.0의 qemu_cortex_m3에서 큐 깊이 4와 12의 순번 및 dropped 로그를 첨부하고, 만료 검사가 없는 이 실습에서 보관 수와 브라우저의 최종 전달 수가 다른 이유를 설명한다.

### 설계 검토 질문

큐를 늘려 거부 건수를 0으로 줄여도 제어에 쓸 수 있는 최신 표본을 보장하기 어려운 이유는 무엇인가?

[실험 기록 양식](./portfolio.md)

## 확장 실습 · QEMU에서 Zephyr 타이머와 큐 연결하기

Ubuntu 24.04 LTS x86-64 또는 WSL2 · Python 3.12 · Zephyr v4.2.0 · SDK 0.17.2 · qemu_cortex_m3

주기 타이머의 만료 함수가 순번을 큐에 넣고 main 스레드가 꺼낸다. 12회로 제한된 생산 실험에서 큐가 가득 차면 어떤 순번이 누락되는지 확인한다.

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

### 2. 작업 폴더와 틱 설정

queue05에 CMakeLists.txt와 prj.conf를 만든다. 초당 1,000틱으로 설정하고 주기 타이머 간격은 1ms로 둔다. 결과를 실제 장비의 시간 보장으로 해석하지 않는다.

완성 파일 [queue05/CMakeLists.txt](./queue05/CMakeLists.txt)

완성 파일 [queue05/prj.conf](./queue05/prj.conf)

```
. "$HOME/pai-west42/bin/activate"
cd "$HOME/pai-z42"
mkdir -p queue05/src
cd queue05
cat > CMakeLists.txt <<'CMAKE'
cmake_minimum_required(VERSION 3.20.0)
find_package(Zephyr REQUIRED)
project(queue05)
target_sources(app PRIVATE src/main.c)
CMAKE
cat > prj.conf <<'CONF'
CONFIG_PRINTK=y
CONFIG_SYS_CLOCK_TICKS_PER_SEC=1000
CONFIG_MAIN_STACK_SIZE=1536
CONF
```

### 3. 만료 함수와 소비 스레드 작성

타이머에서 대기 없이 12개의 항목을 보낸다. 첫 실험에서는 소비를 일부러 늦춰 큐의 수용량을 직접 확인한다. 완료 세마포어로 마지막 송신 시도를 확인한 뒤에만 결과를 출력한다.

완성 파일 [queue05/src/main.c](./queue05/src/main.c)

```
cat > src/main.c <<'C'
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
        printk("timer timeout\n");
        return 1;
    }
    while (k_msgq_get(&samples, &item, K_NO_WAIT) == 0) {
        printk("seq=%u\n", item);
        ++received;
    }
    printk("sent=%u kept=%u dropped=%u\n", number, received, rejected);
    return 0;
}
C
```

### 4. 게스트 빌드와 실행

큐 용량은 4개다. 마지막 로그를 확인한 후 QEMU에서 Ctrl+A를 누르고 이어서 X를 눌러 종료한다. Zephyr의 main이 반환한 뒤에도 유휴 스레드는 남을 수 있다.

```
west build -b qemu_cortex_m3 -d build .
west build -d build -t run
```

### 5. 용량을 늘려 대조

같은 폴더에서 큐 길이를 12개로 변경한다. 타이머 횟수와 소비 시작 시점은 그대로 둔다.

```
sed -i 's/^#define DEPTH 4$/#define DEPTH 12/' src/main.c
west build -d build
west build -d build -t run
```

### 검증 기준

첫 실행은 seq=1부터 seq=4까지 남고 sent=12 kept=4 dropped=8이 나온다. 두 번째 실행에서는 sent=12 kept=12 dropped=0이 된다. 두 경우 모두 kept와 dropped의 합이 12여야 한다.

### 문제 해결

QEMU를 찾지 못하면 west sdk list와 SDK 호스트 도구 설치 상태를 확인한다. timer timeout이 보이면 실제 빌드의 틱 설정과 타이머 시작 지점을 확인한다. 메시지 전송에서 대기를 허용하면 ISR 사용 조건에 맞지 않는다.

[Zephyr의 QEMU Cortex-M3 실행 예제](https://docs.zephyrproject.org/latest/boards/qemu/cortex_m3/doc/index.html)

## 단원 마무리

두 작업이 각각 10 ms마다 한 번씩 3 ms를 사용한다. 동시에 준비되고 각자의 기한이 준비 후 4 ms라면 단일 프로세서에서 둘 다 기한을 지킬 수 있는가?

<details><summary>모범 답안 보기</summary>

두 작업의 평균 사용률은 합해서 60%다. 그러나 처음 4 ms 안에 총 6 ms의 계산을 끝내야 한다. 단일 프로세서에서는 우선순위를 어떻게 조정해도 불가능하므로 작업량을 줄이거나 준비 시각과 기한을 재검토한다.

</details>

제때 작업을 실행하려면 운영체제부터 정상적으로 시작돼야 한다. 다음 단원에서는 더 큰 메모리와 여러 초기화 단계를 거쳐 리눅스가 실행되기까지의 과정을 추적한다.
