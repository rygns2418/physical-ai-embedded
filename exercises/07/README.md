# 07 · 임베디드 리눅스

임베디드 리눅스에서는 커널이 하드웨어 자원을 관리하고 여러 프로그램이 그 자원을 함께 사용한다. 대상 프로세서에 맞는 실행 파일과 커널, 파일시스템을 구성하고 제한된 메모리와 저장 공간에서 프로그램이 실행되는 조건을 분석한다.

[심화 이론과 응용 실험](./review.md)

## 핵심 원리

부트 체인의 마지막에 실행된 커널은 메모리를 관리하고 프로세스마다 접근할 수 있는 영역을 구분한다. 프로세스는 실행 중인 프로그램과 그에 배정된 자원을 합친 개념이다. 센서 값을 처리하는 프로그램은 자신의 영역인 사용자 공간에서 계산하고, 파일 읽기처럼 커널의 권한이 필요한 일은 시스템 호출을 통해 요청한다. 이런 프로그램들을 시작하려면 커널이 먼저 파일 경로의 기준이 되는 루트 파일시스템에서 첫 사용자 프로세스의 실행 파일을 찾을 수 있어야 한다.

### 예시로 이해하기

첫 프로세스의 실행 파일이 80 KiB이고 실행에 필요한 로더가 32 KiB, 공유 라이브러리가 256 KiB라면 세 파일의 합은 368 KiB다. 파일시스템 자체의 관리 공간과 실행 중 사용할 메모리는 별도로 계산한다.

## 코드 예제

내장 편집기에서 실행하거나 Python 3.12 이상으로 각 파일을 따로 실행한다.

### 1. 크로스 컴파일과 ABI

실행 파일의 헤더와 로더 경로를 대조해 프로그램이 시작되지 않는 두 원인을 구별한다.

[ELF 식별자와 로더 목록 대조](./lesson_07-01.py)

실험용 ELF 헤더 앞부분을 합성한다. 기종 확인을 통과한 경우에만 별도로 추출했다고 가정한 로더 경로를 대조한다.

```sh
python lesson_07-01.py
```

예상 출력

```text
62 wrong-arch
183 no-loader
183 header-and-loader-ok
```

첫 번째 입력의 기종 번호를 183으로 바꾸면 첫 결과도 no-loader가 된다. 마지막 결과는 공유 라이브러리까지 확인한 상태를 뜻하지 않는다.

읽는 쪽의 <H를 >H로 바꾸면 183이 46848로 해석된다. 식별자의 여섯 번째 바이트가 1이면 리틀엔디언으로 읽도록 복구한다.

**연계 수업**　[17-04 연산 그래프와 융합](../17/README.md)

학습한 모델의 정규화와 선형 연산을 하나의 C 함수로 만들었다고 하자. 개발 PC에서 같은 결과를 얻은 뒤에는 임베디드 보드의 명령어와 실행 환경에 맞게 다시 빌드해야 한다.

[관련 코드 예제 · 정규화와 선형층을 한 식으로 합치기](../17/lesson_17-04.py)

### 2. 커널 설정과 Image

부팅 초기에 필요한 드라이버의 위치를 결정하고 커널 산출물별 용도를 구분한다.

[루트 마운트 이전에 쓸 수 있는 드라이버 찾기](./lesson_07-02.py)

기타 의존성은 충족되었다고 가정한다. 각 설정에서 내장 기능과 초기 RAM에서 적재한 모듈의 합집합을 구한다.

```sh
python lesson_07-02.py
```

예상 출력

```text
block,ext4
ext4
mount-ready
```

ext4를 y로 바꾸면 두 번째 경우부터 mount-ready가 출력된다. 초기 RAM에 넣어야 하는 항목이 줄어든다.

block을 n으로 두면 마지막에도 block이 남는다. 구성에서 빠진 기능은 파일 이름을 목록에 추가해도 생기지 않는다. 설정과 빌드 산출물을 함께 다시 확인한다.

**연계 수업**　[09-01 외부 모듈과 Kbuild](../09/README.md)

루트 파일시스템을 읽는 데 필요한 코드와 부팅 뒤에 불러도 되는 드라이버를 구분했다. 후자를 외부 모듈로 만들면 실행 중인 커널의 어떤 빌드 정보를 보관해야 할까?

[관련 코드 예제 · 빌드 명세의 불일치 항목 찾기](../09/lesson_09-01.py)

### 3. 초기 RAM 파일시스템과 PID 1

커널이 초기 사용자 공간으로 제어를 넘기려면 어떤 파일과 실행 조건이 필요한지 설명한다.

[가상 initramfs 내용물 검사](./lesson_07-03.py)

셸은 정적 실행 파일이고 /bin/sh는 같은 디렉터리의 busybox를 가리키는 링크다. 스크립트의 실행 비트와 인터프리터 링크를 확인하고 줄바꿈 방식도 비교한다.

```sh
python lesson_07-03.py
```

예상 출력

```text
init-not-executable
missing-interpreter
ready
missing-interpreter
```

세 번째 검사에서 링크 값을 절대 경로 /bin/busybox로 바꿔도 ready가 나온다. 마지막 검사의 chr(13)을 제거하면 이 경우도 통과한다.

마지막 예제의 chr(13)은 CRLF 줄 끝의 CR이 해석기 이름에 남은 상태다. 파일이 있어도 이름이 다르면 찾지 못한다. 원본 스크립트를 LF로 저장하고 아카이브를 다시 만든다.

**연계 수업**　[06-04 U-Boot와 LK](../06/README.md)

초기 파일시스템 안의 실행 파일이 모두 정상인데도 PID 1이 시작되지 않을 수 있다. 부트로더가 실제로 넘긴 RAM 구간이 커널이나 장치 트리와 겹치지 않는지 거꾸로 따라가 보자.

[관련 코드 예제 · 부팅 파일의 RAM 구간 충돌 찾기](../06/lesson_06-04.py)

### 4. 루트 장치와 부팅 로그

시리얼 로그의 마지막 성공 지점을 근거로 다음 조사 범위를 좁힌다.

[부팅 사건의 마지막 증거 찾기](./lesson_07-04.py)

초기 RAM을 생략한 예의 로그를 사건 이름으로 줄였다. 마지막으로 확인된 사건에 따라 다음 관찰 대상을 고른다.

```sh
python lesson_07-04.py
```

예상 출력

```text
320 root-and-fs
420 init
590 app
```

첫 사례 끝에 (400, "mounted")를 추가하면 출력이 400 init으로 바뀐다. 마운트까지 성공했다는 추가 증거를 반영한 결과다.

사건 목록을 역순으로 주면 시간 판단이 뒤집힌다. 단일 부팅에서 같은 시계로 수집한 자료만 모아 타임스탬프로 정렬한다.

**연계 수업**　[09-03 probe와 지연 초기화](../09/README.md)

저장장치가 늦게 나타나면 루트 파일시스템을 여는 시각도 늦어진다. 장치가 사용할 클록이나 전원 공급자가 아직 없는 경우와 장치 설정이 잘못된 경우를 구분해 보자.

[관련 코드 예제 · 재시도할 오류만 대기열로 분리](../09/lesson_09-03.py)

### 5. Buildroot의 이미지 구성

호스트 도구, 개발용 파일과 실제 배포 이미지를 구분하고 의존성이 용량에 미치는 영향을 계산한다.

[의존성까지 포함한 파일 크기 계산](./lesson_07-05.py)

가상 패키지 목록에서 직접 선택한 항목과 간접 의존성을 모두 찾아 중복 없이 합산한다.

```sh
python lesson_07-05.py
```

예상 출력

```text
370
300
190
```

io에 30KiB인 math를 의존성으로 추가하고 packages에 "math": (30, [])를 넣으면 세 결과가 각각 30KiB 늘어난다.

정의되지 않은 패키지까지 참조하면 KeyError가 발생한다. 오류 이름이 그래프의 어느 간선에서 유입됐는지 추적하고 패키지를 정의하거나 잘못된 참조를 고친다.

**연계 수업**　[17-02 메모리 대역폭과 연산 병목](../17/README.md)

보드에 추론 엔진을 넣을 때 저장장치에는 프로그램과 라이브러리의 자리가 필요하다. 실행 중에는 가중치와 중간 데이터를 주고받을 대역폭도 필요하다. 두 요구량의 단위부터 비교해 보자.

[관련 코드 예제 · 연산기만 빨라지는 경우 비교하기](../17/lesson_17-02.py)

### 6. Yocto의 레이어와 레시피

한 소스에서 여러 제품 이미지를 만들 때 공통 정책, 보드 차이, 앱 패키지를 어디에 둘지 설계한다.

[제품 이미지와 개발 이미지의 파일 차이](./lesson_07-06.py)

간단한 집합으로 설치 패키지를 합성한다. 빌드 전용 도구가 실제 이미지에 섞이지 않는지 확인한다.

```sh
python lesson_07-06.py
```

예상 출력

```text
A decoder init sensor uart-a
A decoder init sensor trace uart-a
B decoder init sensor uart-b
B decoder init sensor trace uart-b
```

trace를 common으로 옮기면 보드별 두 출력이 같아진다. 개발 도구를 항상 설치하는 정책으로 바뀐 것이다.

runtime을 반영하는 줄을 빼면 sensor가 있어도 decoder가 사라진다. 실제 빌드에서는 이미지의 패키지 명세와 앱의 실행 의존성을 대조한다.

**연계 수업**　[18-07 장치 간 이식과 인터페이스 설계](../18/README.md)

같은 제어 앱을 두 보드용 제품 이미지에 넣는다면 보드에 따라 바뀌는 드라이버와 공통 프로그램을 어느 레이어에 둘까? 카메라를 바꿔도 앱이 받아야 하는 정보부터 정해 보자.

[관련 코드 예제 · 누적 기록에서 빠진 촬영 경계 찾기](../18/lesson_18-07.py)

### 7. 공유 페이지와 메모리 예산

프로세스마다 보이는 메모리 총합이 물리 메모리 사용량과 다른 이유를 페이지 단위로 계산한다.

[프로세스 종료 전후의 RSS와 PSS](./lesson_07-07.py)

숫자 하나가 물리 페이지 하나를 가리킨다. 각 앱은 한 페이지를 한 번씩만 매핑한다. 공유자를 세고 두 통계가 달라지는 과정을 검산한다.

```sh
python lesson_07-07.py
```

예상 출력

```text
cam 20 16.0
log 12 8.0
mapped 24
log 12 12.0
mapped 12
mapped 0
```

log에 전용 페이지 5를 추가한다. 두 측정에서 log의 RSS와 PSS가 각각 4KiB 늘고 cam은 변하지 않는다.

공유 수를 앱의 전체 개수로 대체하면 전용 페이지까지 나누어 첫 단언이 실패한다. 각 페이지가 등장한 횟수를 독립적으로 구한다.

**연계 수업**　[17-05 가속기와 파이프라인](../17/README.md)

카메라 수집, 추론, 동작 기록을 세 프로세스로 나누면 영상 버퍼를 공유할 수 있다. 동시에 처리하는 프레임 수를 늘렸을 때 실제로 더 필요한 메모리와 지연 변화를 함께 예상해 보자.

[관련 코드 예제 · 단계별 종료 시각 표 만들기](../17/lesson_17-05.py)

### 8. 설정 파일의 원자적 교체와 복구

다른 프로세스가 변경을 관찰하는 시점과 전원 중단 뒤에도 변경이 남는 시점을 구분한다.

[교체 단계마다 관찰자가 보는 버전 비교](./lesson_07-08.py)

가상 저장 절차에서 파일 내용 동기화, 이름 교체, 디렉터리 동기화를 구분한다. 마지막 열은 절차상 완료를 확인한 버전이다. 실제 장애 복구 결과의 예측값은 아니다.

```sh
python lesson_07-08.py
```

예상 출력

```text
file 4 4 4
rename 4 5 4
dir 4 5 5
open 5 5 5
missing-file-sync
```

첫 목록에서 dir을 빼면 새로 연 독자는 5를 보지만 마지막 열은 4다. 교체와 완료 판정이 일치하지 않는 구간을 찾는다.

rename 처리에서 handle까지 갱신하면 기존 독자의 버전이 즉시 바뀐다. 경로와 열린 파일의 참조를 분리하고 open 사건에서만 새 참조를 가져온다.

**연계 수업**　[03-08 전원 차단 뒤 설정 복구](../03/README.md)

장치가 새 보정값을 읽는 시점에 설정 파일을 쓰고 있다면 어느 버전이 보일까? 이전 버전의 보존과 새 버전의 확정을 MCU의 플래시 저장 절차에도 적용해 보자.

[관련 코드 예제 · 모든 쓰기 경계에서 재시작해 보기](../03/lesson_03-08.py)

**리눅스에서 제어 프로그램 실행하기**

부트로더가 넘긴 커널에 첫 사용자 프로그램을 연결한다. 지금은 명령을 전달하는 이 프로그램에 나중에는 학습 모델의 계산도 포함한다.

## 프로젝트 실습 07 · ARM64용 실시간 리눅스 커널 빌드하기

리눅스가 중요한 작업에 더 빨리 실행 기회를 주도록 커널을 설정하고, 부팅 직후 실행할 프로그램을 준비합니다.

QEMU ARM64 virt · Linux 6.12

### 시작하기 전에

실습 06에서 쓴 가상 컴퓨터와 부팅 파일을 유지합니다. 실습에 쓸 리눅스 소스의 실제 위치를 아래 KERNEL_SRC에 지정하세요.

### 이번에 할 일

커널은 프로세서 시간과 메모리, 장치 사용을 관리하는 운영체제의 핵심입니다. 우선순위가 높은 작업이 실행을 기다리는 구간을 줄이도록 PREEMPT_RT를 켭니다. 부팅 메시지를 읽을 직렬 콘솔과 장치 트리 지원도 포함해 커널을 빌드하세요. 첫 프로그램인 init.c는 다른 라이브러리 파일 없이도 시작할 수 있게 정적으로 링크하고 초기 파일시스템에 넣습니다.

[결과 해설 · 커널이 부팅된 뒤 누가 첫 명령을 받는가](../../platform/study/07.md)

[종합설계 단계별 안내](../../platform/design/linux-system.md) · [준비물](../../platform/MATERIALS.md) · [가상 MCU 대체 경로](../../platform/virtual.md)

아래 명령은 `platform` 폴더에서 실행하세요.

```bash
export KERNEL_SRC="$HOME/src/linux-6.12"
bash linux/build.sh kernel
bash linux/build.sh root
grep -E '^CONFIG_(PREEMPT_RT|HZ|OF)=' linux/out/kernel/.config
file linux/out/init linux/out/kernel/arch/arm64/boot/Image
```

### 결과 확인과 다음 단계

Image는 커널 파일이고 root.cpio는 첫 프로그램이 들어 있는 초기 파일시스템입니다. 두 파일을 가상 컴퓨터에 넘기면 커널이 메모리에 파일시스템을 풀어 첫 프로그램을 실행할 수 있습니다. 다음에는 이 커널에 관절 정보를 전달합니다.

## 연습문제 · 현장 데이터 수집기의 부팅 의존성

연결 수업  07-02, 07-03, 07-04

어떤 드라이버는 장치 파일을 읽어야 적재되고 그 파일이 바로 해당 장치에 저장돼 있을 수 있다. 필요한 기능을 단계별로 열어 가는 모형을 만들면 패키지 누락과 시작 순서가 꼬인 구성을 분리해 조사할 수 있다.

ready는 처음부터 쓸 수 있는 기능 이름 목록이다. rules는 (새 기능, 필요한 모든 기능 목록)의 쌍이다. 한 차례마다 직전까지 준비된 기능으로 가능한 모든 기능을 동시에 열고, 목표 goal이 처음 준비되는 차례를 반환하라. 처음부터 가능하면 0, 더 이상 변화가 없으면 −1이다.

[시작 코드와 시험](./design_07.py) · [참조 풀이](./solution_07.py)

함수를 완성하고 `python design_07.py`를 실행한다. 마지막 줄이 6/6 통과인지 확인한다.

### 힌트

한 규칙을 처리한 직후 have를 수정하면 목록 순서에 따라 차례 수가 달라진다.

### 풀이 해설

새 기능이 있을 때마다 유한 집합의 크기가 증가하므로 종료된다. −1은 도달 불가능하다는 사실만 말한다. 미충족 항목을 재귀적으로 따라가야 순환과 누락을 구분할 수 있다. 차례 수를 실제 부팅 초로 해석하지 않는다.

### 다른 조건에 적용하기

원격 파일 서버에서 루트를 읽는다면 첫 단계로 무엇이 필요한가?

네트워크 장치와 그 드라이버, 주소 설정, 원격 파일시스템에 필요한 기능을 의존성으로 추가한다. 처음엔 읽을 수 없는 루트에만 들어 있는 기능을 찾아 내장 또는 초기 램디스크로 옮긴다.

## 포트폴리오 · 루트 파일시스템 의존성 분석표

### 구현할 내용

solve에서 직전 차례까지 준비된 기능만 이용해 다음 차례에 열릴 기능을 결정한다. 진행이 멈추면 목표에서 시작해 미충족 조건을 거슬러 올라가며 누락된 기능과 순환하는 경로를 구분해 출력한다.

### 비교 실험

기존 순환 시험에서 disk를 처음부터 제공한 경우와 누락 시험에서 fs를 추가한 경우를 각각 실행한다. 수정 전에는 두 결과가 모두 −1이지만 원인은 어떻게 다른지, 수정 후 root가 몇 번째 차례에 준비되는지 기록한다.

### 추가로 수집할 자료

Ubuntu 24.04의 ARM64 QEMU에서 커널은 그대로 두고 init.py의 FIRST를 SECOND로 바꿔 root.gz만 다시 만든 뒤 두 부팅 로그에서 표식과 PID 1을 확인한다.

### 설계 검토 질문

루트 저장 장치에 접근하는 드라이버를 커널에 포함할 때와 초기 램디스크에 넣을 때 각각 어떤 파일을 갱신해야 하는가?

[실험 기록 양식](./portfolio.md)

## 응용 예제 (선택) · ARM64에서 직접 만든 /init 실행하기

Ubuntu 24.04 또는 WSL2의 Ubuntu 24.04 · 빈 실습 폴더 · Python 3, QEMU, 인터넷 연결

기성 커널과 정적 BusyBox로 최소 initramfs를 만든다. 호스트의 파일 시스템을 게스트에 연결할 필요가 없다. 이 장은 사용자 공간 진입을 분리해 확인하는 직접 커널 부팅 실습이다.

### 1. 도구 준비

07 전용 폴더에서 실행한다.

```
sudo apt update
sudo apt install qemu-system-arm python3 ca-certificates
```

### 2. fetch.py

같은 이름으로 빈 실습 폴더에 저장한다.

[fetch.py](./fetch.py)

```
# Pinned Alpine Linux 3.21 AArch64 packages. Nothing is installed on the host.
from urllib.request import urlopen
import gzip, hashlib, io, tarfile
from pathlib import Path
base = "https://dl-cdn.alpinelinux.org/alpine/v3.21/main/aarch64/"
files = [
    ("linux-virt-6.12.120-r0.apk", "boot/vmlinuz-virt",
     "6765e153d29e3e4a9083fada92b3b84eeaaa772dfa4d06fdbf022ad897e86b6c"),
    ("busybox-static-1.37.0-r15.apk", "bin/busybox.static",
     "47e3f057ab7742f95245a61d9bd0908f67bcb5660777b9dbab03de1c8eb51b76"),
]
for package, name, digest in files:
    data = urlopen(base + package, timeout=90).read()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(package)
    with tarfile.open(fileobj=io.BytesIO(gzip.decompress(data)),
                      mode="r:", ignore_zeros=True) as archive:
        item = archive.getmember(name)
        if not item.isfile():
            raise ValueError(name)
        Path(name.split("/")[-1]).write_bytes(archive.extractfile(item).read())
        print(name, item.size)

```

### 3. 두 파일 가져오기

Alpine 3.21의 AArch64 패키지에서 커널과 정적 실행 파일만 추출한다.

```
python3 fetch.py
file vmlinuz-virt busybox.static
```

### 4. init.py

같은 이름으로 빈 실습 폴더에 저장한다.

[init.py](./init.py)

```
# newc initramfs writer. No root privileges or host device nodes required.
from pathlib import Path
import gzip
out = bytearray()
def entry(name, mode, body=b'', major=0, minor=0):
    pathname = name.encode() + b'\0'
    fields = [len(out)+1,mode,0,0,1,0,len(body),0,0,major,minor,len(pathname),0]
    out.extend(b'070701' + ''.join(f'{v:08x}' for v in fields).encode() + pathname)
    out.extend(bytes(-len(out) % 4))
    out.extend(body)
    out.extend(bytes(-len(out) % 4))
for d in ['bin','dev','proc']:
    entry(d, 0o040755)
entry('dev/console',0o020600,major=5,minor=1)
entry('bin/busybox',0o100755,Path('busybox.static').read_bytes())
entry('bin/sh',0o120777,b'busybox')
entry('init',0o100755,b'''#!/bin/sh
/bin/busybox mount -t proc proc /proc
echo "FIRST pid=$$"
/bin/busybox uname -m
/bin/busybox cat /proc/cmdline
/bin/busybox poweroff -f
''')
entry('TRAILER!!!',0)
Path('root.gz').write_bytes(gzip.compress(out, mtime=0))

```

### 5. 첫 프로세스 확인

init.py가 만드는 /init은 게스트 전용이다. 게스트에서 로그를 남기고 종료하도록 구성했다.

[run.sh](./run.sh)

```
set -eu
python3 init.py
timeout 45s qemu-system-aarch64 -M virt -cpu cortex-a57 -m 512M \
  -nographic -monitor none -nic none -no-reboot \
  -kernel vmlinuz-virt -initrd root.gz \
  -append "console=ttyAMA0 rdinit=/init quiet"

```

### 검증 기준

FIRST pid=1, aarch64, console=ttyAMA0 rdinit=/init quiet가 차례로 나온다. PID 1이 실행됐다는 사실은 압축을 풀고 스크립트 해석기까지 실행하는 데 성공했다는 증거다. /init의 FIRST를 SECOND로 고쳐 어느 산출물만 다시 만들면 되는지 확인한다.

### 문제 해결

패키지가 교체되어 404가 뜨면 아래 배포판에서 같은 아키텍처의 linux-virt와 busybox-static을 확인하고 해당 버전과 검증한 해시를 함께 갱신한다. 실행 오류는 /bin/sh 링크, 아키텍처, LF 줄바꿈, 실행 권한 순으로 좁힌다.

[Alpine Linux 3.21 AArch64 패키지](https://dl-cdn.alpinelinux.org/alpine/v3.21/main/aarch64/)

## 단원 마무리

첫 실행 파일이 올바른 경로에 있는데도 커널이 실행할 파일을 찾을 수 없다고 보고한다. 무엇을 더 확인해야 할까?

<details><summary>모범 답안 보기</summary>

동적 연결 방식이라면 실행 파일에 기록된 로더 경로를 확인한다. 로더는 필요한 라이브러리를 연결해 실행을 준비하는 프로그램이다. 커널이 지정된 경로에서 로더를 열지 못해도 파일을 찾지 못했다는 오류가 발생한다.

</details>

학습 모델의 가중치만 바뀌면 커널까지 다시 빌드해야 할까?

<details><summary>풀이와 설계 이유</summary>

이 실습에서는 가중치가 사용자 프로그램에 포함된다. 그 프로그램을 담은 초기 파일시스템만 새로 만들고 기존 커널과 디바이스 트리를 재사용한다.

</details>

커널이 자원을 관리하려면 먼저 어떤 장치가 어디에 연결되었는지 알아야 한다.
