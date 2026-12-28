# 09 · 리눅스 디바이스 드라이버

센서가 값을 만드는 시점과 프로그램이 그 값을 읽는 시점은 서로 다를 수 있다. 리눅스 드라이버가 장치를 초기화하고 데이터를 받아 사용자 프로그램에 전달하기까지 자원과 데이터의 소유권을 관리하는 방법을 익힌다.

[심화 이론과 응용 실험](./review.md)

## 핵심 원리

디바이스 트리에 기술된 장치와 연결되면 드라이버는 필요한 자원을 확보하고 장치를 사용할 수 있는 상태로 만든다. 장치는 새 데이터가 생기면 인터럽트라는 신호로 프로세서에 알릴 수 있다. 이때 프로그램이 바로 실행된다는 보장이 없으므로 드라이버는 데이터를 임시 저장 공간인 버퍼에 보관한다. 쓰는 쪽이 기록을 끝낸 뒤 읽는 쪽에 넘기고, 읽기가 끝난 공간만 다시 써야 서로 다른 시점의 값이 섞이거나 사라지는 일을 막을 수 있다.

### 예시로 이해하기

버퍼에 측정값을 8개까지 보관할 수 있고 현재 3개가 남아 있다. 프로그램이 쉬는 동안 새 값 6개가 들어오면 총 9개가 되어 한 자리가 부족하다. 가장 오래된 값을 버리는 정책이라면 최근 8개만 남는다.

## 기본 실습

내장 편집기에서 실행하거나 Python 3.12 이상으로 각 파일을 따로 실행한다.

### 1. 외부 모듈과 Kbuild

외부 모듈을 어느 커널에 맞춰 빌드해야 하는지 판단하고 소스에서 .ko까지 연결한다.

[빌드 명세의 불일치 항목 찾기](./lesson_09-01.py)

실습용 세 항목으로 배포 전 대조표를 만든다. 실제 커널 로더의 전체 검사를 대체하지 않는다.

```sh
python lesson_09-01.py
```

예상 출력

```text
arch,release
config
metadata-ok
```

기준 명세에 compiler="v1"을 추가하고 첫 두 모듈은 그대로 둔다. 두 출력의 끝에 compiler가 붙는다.

모든 모듈이 metadata-ok라면 명세를 대상 딕셔너리와 같은 객체로 재사용했는지 본다. 독립 복사본을 만든 후 한 항목만 변경해 검사한다.

### 2. 플랫폼 장치와 매칭

모듈 적재, 장치 등록, 호환성 판정, 드라이버 연결을 각각 확인한다.

[같은 모듈에서 결과가 다른 장치 세 개](./lesson_09-02.py)

등록된 드라이버 한 개와 장치 세 개를 대조한다. 결과 문자열은 관찰이 끝난 뒤 각 장치가 도달한 단계다.

```sh
python lesson_09-02.py
```

예상 출력

```text
A unmatched
B probe-error
C bound
```

지원 표에 lab,enc-v2를 추가하면 A도 bound가 된다. B의 자원 오류는 그대로 남는다.

장치 C의 호환 목록을 하나의 긴 문자열로 합치면 집합이 문자열의 글자들을 비교하게 된다. 문자열 목록을 그대로 전달한다.

### 3. probe와 지연 초기화

자원이 늦게 준비되는 경우와 설정이 잘못된 경우를 구분해 재시도 여부를 설명한다.

[재시도할 오류만 대기열로 분리](./lesson_09-03.py)

초기화 요청 두 건을 처리한다. 공급자가 준비되는 시점과 두 번째 시도 시점을 따로 지정한다.

```sh
python lesson_09-03.py
```

예상 출력

```text
12 encoder defer
12 sensor bad-property
35 encoder ready
```

클록 준비 시점을 40으로 늦추고 시도 목록에 45를 추가하면 encoder가 두 번 대기한 뒤 성공한다.

모든 오류를 retry에 다시 넣으면 잘못된 sensor 항목까지 반복된다. 속성 유효성 검사와 자원 준비 상태 검사를 다른 경로로 처리한다.

### 4. MMIO와 자원 수명

메모리 매핑 레지스터의 범위를 확인하고 초기화 도중 실패했을 때의 해제 순서를 정한다.

[가상 레지스터 뱅크에서 범위와 정렬 검사](./lesson_09-04.py)

실제 장치 대신 바이트 배열을 사용한다. 주소 구간 안에 있는지 먼저 확인한 뒤 4바이트 정렬을 검사한다.

```sh
python lesson_09-04.py
```

예상 출력

```text
28 4660
26 alignment
30 range
32 range
```

28번 위치의 첫 두 바이트를 서로 바꾸면 첫 값은 0x3412인 13330으로 변한다.

단순 슬라이스만 쓰면 영역 끝을 넘어도 남은 바이트로 짧은 값을 만들 수 있다. 길이와 정렬 검사를 추출보다 먼저 실행한다.

### 5. 인터럽트와 대기열

빠른 알림 처리와 시간이 걸리는 작업을 분리하고 한정된 대기열에서 누락되는 사건을 센다.

[버스트 입력에서 유실 표본 계수](./lesson_09-05.py)

각 시간 칸에서 생산을 먼저 하고 소비는 최대 한 개로 제한한다. 가득 차면 새 표본을 버린다.

```sh
python lesson_09-05.py
```

예상 출력

```text
0 0 0
4 2 1
2 2 2
0 1 2
0 0 2
```

용량을 5로 늘리면 누적 손실은 0이고 마지막에 2개가 남아 있다. 대기 시간을 함께 평가한다.

먼저 소비한 후 생산하도록 순서를 뒤집으면 동일한 시간 칸의 의미가 달라진다. 사건이 경계에 도착하는 순서를 모델 설명과 일치시킨다.

### 6. 사용자 공간과 진단

장치 연결과 앱의 읽기 성공을 구분하고 신호가 끊긴 경계를 카운터로 찾는다.

[구간별 카운터로 누락 위치 좁히기](./lesson_09-06.py)

하나의 알림이 정확히 한 표본을 만들고 소비자는 한 개라고 가정한다. 생산 단계 누락과 큐에서 설명되지 않는 감소를 계산한다.

```sh
python lesson_09-06.py
```

예상 출력

```text
2 0
0 0
0 2
```

마지막 구간에서 읽은 수를 102로 바꾸면 큐의 감소분까지 설명된다. 한 구간에서 입고보다 출고가 많아도 초기 재고가 있으면 가능하다.

첫 항목을 누적 총량으로, 나머지를 구간 증가량으로 넣으면 오차가 커진다. 같은 기준 시각에 수집한 두 스냅샷의 차이로 통일한다.

### 7. DMA 버퍼의 소유권과 동기화

장치가 수신 버퍼를 채우는 시점과 CPU가 그 내용을 읽을 수 있는 시점을 구별하고 재사용 순서를 검증한다.

[프레임 버퍼의 잘못된 재사용 검출](./lesson_09-07.py)

DMA 매핑을 유지한 채 반복해서 수신하는 장치를 가정한다. 실제 커널을 호출하지 않고 교육용 규약을 처음 어긴 위치와 사건 이름을 출력한다.

```sh
python lesson_09-07.py
```

예상 출력

```text
free
step 3 rejects read
step 2 rejects submit
writing
```

정상 순서에서 sync_device를 빼고 다시 submit을 요청한다. 다섯 번째 단계에서 reader 상태의 슬롯을 재사용하려 하므로 거절된다.

완료 직후 reader로 넘어가면 동기화 누락을 검출하지 못한다. 장치의 완료 사건과 CPU 접근 허용을 별도 전이로 유지한다.

### 8. 짧은 읽기와 사용자 공간 전달

read의 짧은 성공, 일시적인 대기, 스트림 종료를 구별하고 조각난 센서 레코드를 순서대로 복원한다.

[읽기 기록에서 누락된 꼬리 검출](./lesson_09-08.py)

None은 EAGAIN, 빈 바이트열은 파이프 끝, 다른 값은 실제로 읽은 바이트를 나타낸다. 0.1도 단위의 부호 있는 값을 해석한다.

```sh
python lesson_09-08.py
```

예상 출력

```text
7 23.5
8 -1.2
tail 0
7 23.5
tail 3
tail 0
```

둘째 호출에서 raw[4:7]을 raw[4:]로 바꾸면 마지막 바이트가 도착해 두 번째 온도도 읽고 tail은 0이 된다.

if not chunk로 None과 빈 바이트열을 함께 검사하면 대기를 종료로 오해한다. 두 사건을 별도로 분기하고 아직 덜 받은 자료를 유지한다.

## 설계 과제 · 센서 드라이버의 실패 경로 복구

연결 수업  09-03, 09-04, 09-05

초기화 도중의 실패는 정상 종료와 다른 자원을 남긴다. 센서의 콜백이 버퍼를 참조한다면 버퍼를 해제하기 전에 콜백이 끝나야 한다. 이 모형의 각 자원은 앞서 획득한 자원에만 의존한다. 장치별 획득 이력을 사용해 역순으로 되돌린다.

ops는 (자원 이름, 획득 성공 여부) 목록이며 이름은 서로 다르다. 첫 실패에서 처리를 중단하고 ("FAIL", 해제 순서 목록)을 반환하라. 모두 성공하면 분리 시점에 해제할 순서를 ("READY", 목록)으로 반환한다. 실패한 자원은 소유한 적이 없다.

[시작 코드와 시험](./design_09.py) · [참조 풀이](./solution_09.py)

함수를 완성하고 `python design_09.py`를 실행한다. 마지막 줄이 6/6 통과인지 확인한다.

### 힌트

획득에 성공한 자원만 스택에 쌓는다. 처음 실패한 시점의 스택이 복구 대상이다.

### 풀이 해설

등록에 실패하면 등록 해제는 필요 없고 이미 연결된 IRQ와 버퍼 등만 정리한다. 여기서는 각 해제 작업이 동기적으로 끝난다고 가정했다. 실제 비동기 작업은 새 요청 차단과 실행 중인 작업의 종료 확인이 추가로 필요하다.

### 다른 조건에 적용하기

자동 관리되는 자원과 수동 자원을 섞으면 어떤 표를 만들까?

각 자원에 대해 획득 주체, 마지막 사용자, 반환 주체, 반환 전 대기 조건을 쓴다. 같은 자원을 두 경로가 모두 해제하거나 작업이 끝나기 전에 반환하는 경우를 찾는다.

## 포트폴리오 · 드라이버 초기화 실패 복구표

### 구현할 내용

solve에서 획득에 성공한 자원만 쌓아 두었다가 역순으로 해제한다. 시험 코드에서 실패 지점을 한 단계씩 옮기며 각 자원이 정확히 한 번씩 해제되는지 자동으로 검사한다.

### 비교 실험

clk, buf, irq, dev 순서로 획득할 때 네 단계에서 각각 한 번씩 실패시키고 모두 성공한 경우와 비교한다. 해제 개수가 차례로 0, 1, 2, 3, 4개인지 확인하고 상태와 해제 순서를 표로 남긴다.

### 확장 실습에서 확보할 자료

외부 모듈 적재가 허용된 Ubuntu 24.04 전용 가상 머신에서 장치 이름의 일치 여부를 바꿔 lsmod 출력과 sysfs의 드라이버 연결, probe 로그를 대조한다.

### 설계 검토 질문

인터럽트 처리기가 버퍼를 사용하는 중이라면 버퍼를 해제하기 전에 어떤 작업을 차단하고 무엇이 끝났는지 확인해야 하는가?

[실험 기록 양식](./portfolio.md)

## 확장 실습 · 가상 엔코더 모듈을 직접 빌드하고 매칭 확인하기

스냅샷을 둘 수 있는 전용 Ubuntu 24.04 가상 머신 · Linux 6.8 계열 · Bash와 관리자 권한 · 빈 폴더. 일반 PC나 실제 로봇에서 모듈을 적재하지 않는다. 외부 모듈을 허용하지 않는 환경에서는 빌드와 modinfo까지만 수행한다.

같은 모듈을 두 번 사용하되 첫 번째에는 장치 이름을 다르게 준다. 플랫폼 버스의 이름 기반 매칭을 관찰하고 모듈 적재와 probe 성공을 구분한다. 예제는 가상 장치와 드라이버를 한 파일에 묶으며 실제 하드웨어 영역에 접근하지 않는다.

### 1. 빌드 환경 확인

가상 머신의 빈 폴더에서 실행한다. 동작 중인 커널과 일치하는 빌드 헤더가 있는지 확인한다.

```
sudo apt update
sudo apt install build-essential kmod "linux-headers-$(uname -r)"
uname -r
test -f "/lib/modules/$(uname -r)/build/Makefile" && echo headers-ok
```

### 2. lab_pair.c

아래 내용을 현재 폴더의 lab_pair.c로 저장한다. 초기화는 드라이버 등록 후 장치를 추가하고 실패한 경우 등록을 되돌린다. 종료 시에는 장치를 먼저 제거한다.

[lab_pair.c](./lab_pair.c)

```
#include <linux/module.h>
#include <linux/platform_device.h>
#include <linux/err.h>

static bool match;
module_param(match, bool, 0444);
static struct platform_device *sample;

static int lab_probe(struct platform_device *pdev)
{
    dev_info(&pdev->dev, "book: probe OK\n");
    return 0;
}

static struct platform_driver lab_driver = {
    .driver = { .name = "book-encoder" },
    .probe = lab_probe,
};

static int __init lab_start(void)
{
    const char *name = match ? "book-encoder" : "book-other";
    int ret = platform_driver_register(&lab_driver);

    if (ret)
        return ret;
    sample = platform_device_register_simple(name, PLATFORM_DEVID_NONE,
                                             NULL, 0);
    if (IS_ERR(sample)) {
        platform_driver_unregister(&lab_driver);
        return PTR_ERR(sample);
    }
    return 0;
}

static void __exit lab_stop(void)
{
    platform_device_unregister(sample);
    platform_driver_unregister(&lab_driver);
}

module_init(lab_start);
module_exit(lab_stop);
MODULE_LICENSE("GPL");
MODULE_DESCRIPTION("Textbook virtual platform pair");
```

### 3. Kbuild와 모듈 생성

다음 명령으로 같은 폴더에 Kbuild를 만든다. 빌드한 모듈의 vermagic 첫 항목을 uname -r과 대조한다.

[Kbuild](./Kbuild)

```
printf 'obj-m := lab_pair.o\n' > Kbuild
make -C "/lib/modules/$(uname -r)/build" M="$PWD" modules
modinfo -F vermagic ./lab_pair.ko
```

### 4. 조건 A · 이름 불일치

다른 실험에서 lab_pair를 로드한 상태라면 먼저 그 실험을 마친다. 각 명령이 성공하면 다음 명령으로 진행한다. 시험 후 모듈을 내려 장치와 드라이버를 함께 정리한다.

```
sudo insmod ./lab_pair.ko match=0
lsmod | grep '^lab_pair '
p=/sys/bus/platform/devices/book-other
test -d "$p" && test ! -L "$p/driver" && echo registered-unbound
sudo rmmod lab_pair
```

### 5. 조건 B · 이름 일치

드라이버 이름과 장치 이름을 같게 설정한다. 현재 연결은 driver 링크로, 초기화 이력은 커널 로그로 확인한다.

```
sudo insmod ./lab_pair.ko match=1
readlink -f /sys/bus/platform/devices/book-encoder/driver
sudo dmesg | grep 'book: probe OK' | tail -n 1
sudo rmmod lab_pair
test ! -d /sys/module/lab_pair && echo unloaded
```

### 검증 기준

A는 lsmod에 lab_pair가 보이고 registered-unbound가 출력된다. B의 링크는 /sys/bus/platform/drivers/book-encoder를 가리키고 로그에는 book: probe OK가 남는다. 마지막에 unloaded가 나타난다. 이 예제는 별도 문자 장치를 등록하지 않으므로 /dev 파일을 요구하지 않는다.

### 문제 해결

빌드 경로가 없으면 VM의 실행 커널과 헤더 패키지 버전을 맞춘다. 서명이나 정책으로 적재가 거부되면 정책은 유지하고 두 조건의 예상 상태를 표로 작성한다. 중간에 멈췄다면 이 실습에서 적재한 lab_pair만 sudo rmmod lab_pair로 정리한다. 외부 모듈 적재 이력은 VM을 재부팅할 때까지 커널 상태에 남을 수 있다.

[Linux · 플랫폼 장치와 드라이버](https://docs.kernel.org/6.8/driver-api/driver-model/platform.html)

## 단원 마무리

버퍼 크기를 두 배로 늘리면 매초 100개를 기록하고 90개를 읽는 상황에서 데이터 손실을 계속 막을 수 있을까?

<details><summary>모범 답안 보기</summary>

매초 10개씩 쌓이므로 빈자리가 100개 더 생겨도 평균적으로 약 10초를 더 견딜 뿐이다. 지속적인 손실을 막으려면 읽기 처리량을 높이거나 입력 빈도를 조절해야 한다.

</details>

데이터를 보관할 수 있어도 처리 시점이 늦으면 필요한 동작을 놓치므로 실행 시간을 분석한다.
