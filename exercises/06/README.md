# 06 · SoC 부트 체인

리셋 직후 첫 명령부터 AArch64 리눅스 진입까지 추적한다. 각 단계가 사용할 수 있는 메모리, 읽어야 할 파일, 다음 단계에 넘길 값을 기준으로 실물 보드와 QEMU의 차이를 설명한다.

## 기본 실습

내장 편집기에서 실행하거나 Python 3.12 이상으로 각 파일을 따로 실행한다.

### 1. Boot ROM과 첫 실행

초기 코드가 이용할 수 있는 저장 공간과 실행 공간을 구별하고 다음 단계가 내부 SRAM에 들어가는지 계산한다.

[초기 로더의 SRAM 예산](./lesson_06-01.py)

적재 크기가 4KiB의 배수로 올라가는 가상 로더를 가정한다. 파일 크기와 실제 점유량이 달라지는 경계를 찾는다.

```sh
python lesson_06-01.py
```

예상 출력

```text
40 40 6 fit
44 44 2 fit
45 48 -2 overflow
48 48 -2 overflow
```

읽기 버퍼를 4KiB에서 2KiB로 줄였다고 가정하면 48KiB 적재 후 여유는 0이다. 필요한 임시 메모리가 더 있는지 살핀다.

파일 크기만 빼면 45KiB가 들어간다고 판단한다. 정렬 단위와 스택·버퍼가 실제로 겹치는 시점을 먼저 표시한다.

### 2. TF-A와 단계별 초기화

AArch64의 대표적인 TF-A 구성에서 각 단계의 역할과 선택 단계를 구별한다.

[선택 구성에 따라 달라지는 기대 로그](./lesson_06-02.py)

세 로그에서 해당 구성에 필요한 첫 누락 표식을 찾는다. 출력이 실제 실행과 일치하는 완전한 교육용 로그라고 가정한다.

```sh
python lesson_06-02.py
```

예상 출력

```text
complete
check BL32
check BL31
```

두 번째 기록을 [1,2,31,32,33]으로 바꾸면 선택한 구성이 기대한 순서와 일치한다.

실제 로그에서는 출력 수준이나 콘솔 전환 때문에 실행된 단계가 보이지 않을 수 있다. 빌드 설정과 중단점 도달 여부를 교차 확인한다.

### 3. FIP와 QEMU 이미지 배치

펌웨어 묶음의 역할을 설명하고 QEMU용 플래시 파일 안에서 두 이미지의 배치 경계를 계산한다.

[가상 플래시의 경계 검증](./lesson_06-03.py)

실제 펌웨어 대신 짧은 식별 표식을 가진 바이트 배열을 만든다. 단순 연결과 오프셋을 맞춘 배치의 차이를 비교한다.

```sh
python lesson_06-03.py
```

예상 출력

```text
163840 0x8000 False
393216 0x40000 True
```

first 길이를 40KiB로 바꾸면 단순 연결의 표식 위치는 0xA000으로 이동하지만 정렬한 파일은 0x40000을 유지한다.

첫 이미지 길이를 257KiB로 키우면 겹침 검사에서 멈춘다. 실제 FIP는 실습용 문자 표식이 아닌 전용 포맷이므로 패키지 도구로 항목을 확인한다.

### 4. U-Boot와 LK

부트로더의 실행 기반과 제품별 부팅 정책을 나누고 이미지 적재 구간의 충돌을 검사한다.

[부팅 파일의 RAM 구간 충돌 찾기](./lesson_06-04.py)

RAM 안에 놓일 세 가상 이미지의 반열린 구간 [시작, 끝)을 만든다. 두 영역의 공통 길이를 계산한다.

```sh
python lesson_06-04.py
```

예상 출력

```text
Image DTB 65536
Image initrd 0
DTB initrd 0
```

DTB를 0x43000000으로 옮기면 세 구간의 교집합이 모두 사라진다. 이 검사는 예약 영역과 실제 RAM 용량을 포함하지 않는다.

두 구간의 끝과 시작이 같은 경우까지 겹침으로 세면 Image와 initrd가 오탐된다. 끝 경계를 포함하지 않는 규칙을 유지한다.

### 5. 커널과 DTB 인계

AArch64 리눅스 진입 규약에서 DTB가 하는 일과 주소 및 크기 조건을 설명한다.

[인계 직전의 레지스터 점검표](./lesson_06-05.py)

커널 인계 조건 중 세 항목만 검사한다. 복수 오류가 발생하면 모두 기록하도록 한다.

```sh
python lesson_06-05.py
```

예상 출력

```text
pass
align,reserved
size
```

마지막 수치 2097153을 2097152로 줄이면 크기 조건을 만족한다. 내부 형식과 메모리 예약 여부는 추가로 검증한다.

정렬을 4바이트로 완화하면 두 번째 사례의 align 오류가 사라진다. 데이터 구조 내부의 필드 폭과 시작 주소의 요구 정렬을 혼동하지 않는다.

### 6. UART 로그와 GDB 진단

마지막으로 확인한 실행 지점과 첫 미확인 지점 사이에 검증 가능한 가설을 세운다.

[정상 로그와 지연 로그 비교](./lesson_06-06.py)

같은 시계의 표식을 가진 두 실행을 비교한다. 뒤쪽 표식이 모두 밀린 경우 최초로 추가 지연이 생긴 구간을 찾는다.

```sh
python lesson_06-06.py
```

예상 출력

```text
BL1 BL2 7 7 0
BL2 BL31 38 38 0
BL31 U-Boot 37 97 60
U-Boot Linux 128 128 0
```

테스트의 마지막 시각만 300으로 바꾸면 마지막 구간에도 30ms의 추가 지연이 나타난다.

모든 시작 시각이 다르면 절대 시각끼리의 단순 차이가 오해를 부른다. 같은 표식의 순서를 확인하고 구간별 경과 시간을 먼저 계산한다.

### 7. 리눅스 Image 헤더와 적재 주소

AArch64 Image 헤더를 직접 해석해 정렬 기준점, 첫 명령의 주소, 커널에 필요한 끝 경계를 계산한다.

[64바이트 헤더에서 RAM 경계 읽기](./lesson_06-07.py)

가상 헤더만 만들어 읽는다. 기준점은 사용 가능한 단일 RAM 구간의 첫 주소라고 가정한다. 상한을 한 바이트 줄인 경우와 오래된 헤더를 함께 검사한다.

```sh
python lesson_06-07.py
```

예상 출력

```text
[0x40080000, 0x40880000)
overflow
align
short format
review
```

오프셋을 0으로 바꾸면 두 번째 검사도 통과한다. 새 끝 경계는 0x40800000으로, 상한을 한 바이트 낮춰도 여유가 있다.

크기를 읽을 때만 `big`으로 바꾸면 첫 검사에서 매우 큰 크기를 얻는다. 원시 바이트와 필드별 엔디언을 확인한 뒤 상한을 다시 계산한다.

### 8. A/B 업데이트와 부팅 성공 판정

새 버전을 시험하는 동안 유지해야 하는 상태를 설계하고 반복 리셋, 마지막 기회의 성공, 이전 버전 복귀를 추적한다.

[리셋 사이에 남아야 할 세 가지 값](./lesson_06-08.py)

각 입력은 한 번의 전원 인가에서 마지막으로 확인한 단계다. 로그 한 줄에서 선택한 슬롯, 남은 시험 기회, 성공 확정 슬롯을 차례로 읽는다.

```sh
python lesson_06-08.py
```

예상 출력

```text
B/1/A B/0/B B/0/B
B/1/A B/0/A A/0/A
A/0/A A/0/A
```

첫 번째 호출의 기회를 1회로 줄이면 `B/0/A A/0/A A/0/A`가 된다. 두 번째 부팅에서 본 ready는 A의 결과다.

성공 조건을 kernel 또는 ready로 넓히면 두 번째 로그에서 실패한 B를 계속 사용한다. 서비스가 실제로 준비된 경우에만 확정하고 리셋 직전 상태를 보존한다.

## 설계 과제 · 부팅 시간의 첫 이상 구간 찾기

연결 수업  06-02, 06-06

로더가 10 ms 늦으면 뒤 단계의 절대 시각도 함께 밀린다. 원인 후보를 찾으려면 각 표식 사이의 증가분을 기준 실행과 비교한다. 두 시계의 원점이 다르더라도 같은 속도로 증가한다면 구간 비교가 가능하다.

각 로그는 한 시계로 잰 네 표식 ROM, DDR, LOADER, OS의 ms 목록이다. 길이가 4가 아니면 "MISSING", 어느 쪽이든 시각이 감소하면 "CLOCK"을 반환한다. 그 뒤 구간 시간이 기준보다 budget 이상 더 걸린 첫 구간의 도착 표식 이름을 반환하라. 해당 구간이 없으면 "OK"다. budget은 양수다.

[시작 코드와 시험](./design_06.py) · [참조 풀이](./solution_06.py)

함수를 완성하고 `python design_06.py`를 실행한다. 마지막 줄이 6/6 통과인지 확인한다.

### 힌트

관측 구간 길이에서 기준 구간 길이를 뺀다. 부팅이 느려 보이더라도 시계가 역행했다면 진단을 보류한다.

### 풀이 해설

각 구간이 2 ms씩 늘고 기준이 3 ms라면 결과는 OK여도 총부팅은 6 ms 늘어난다. 구간별 진단과 전체 기한 판정은 따로 둔다.

### 다른 조건에 적용하기

펌웨어와 커널이 각각 독립된 타이머를 쓰면 어떤 기록을 보탤까?

경계에서 두 쪽 타이머의 대응 표식과 단위를 기록하거나 외부의 한 시계로 모두 측정한다. UART 수신 시각에는 출력 버퍼 지연도 섞일 수 있다.

## 확장 실습 · 두 경로로 U-Boot 진입하기

Ubuntu 24.04 또는 WSL2의 Ubuntu 24.04 · 빈 실습 폴더 · AArch64 virt

먼저 QEMU에 U-Boot를 직접 전달해 콘솔을 확보한다. 다음에는 같은 바이너리를 BL33으로 넣어 TF-A 부트 단계를 추가한다. 두 경로 모두 U-Boot 프롬프트까지가 목표다.

### 1. 패키지 확인

배포판이 제공하는 ARM64용 U-Boot 파일을 확인한다.

```
sudo apt update
sudo apt install qemu-system-arm u-boot-qemu
dpkg -L u-boot-qemu | grep qemu_arm64/u-boot.bin
```

### 2. 경로 A · 직접 실행

QEMU를 시작한 직후 Enter로 자동 부팅을 중단한다. 화면에 => 가 보이면 다음 단계로 간다.

[run.sh](./run.sh)

```
set -eu
rom=/usr/lib/u-boot/qemu_arm64/u-boot.bin
test -r "$rom"
qemu-system-aarch64 -machine virt -cpu cortex-a57 -m 128M \
  -nographic -monitor none -nic none -bios "$rom"

```

### 3. U-Boot 콘솔

다음 명령은 U-Boot 프롬프트에서 입력한다. 출력 중 DRAM 시작 주소, 크기, fdt_blob을 기록한다. 종료는 Ctrl+A를 누른 다음 X다.

```
version
bdinfo
printenv bootcmd
```

### 4. 경로 B · TF-A 빌드

아래는 확장 절차다. 빈 폴더에서 진행한다. FIP에 BL33이 포함되는지 확인하고, BL1과 FIP를 전용 실습 이미지 안에 배치한다.

```
sudo apt install git make gcc build-essential gcc-aarch64-linux-gnu libssl-dev device-tree-compiler
git clone --depth 1 --branch v2.12.0 https://github.com/ARM-software/arm-trusted-firmware.git tfa
cd tfa
make -j2 CROSS_COMPILE=aarch64-linux-gnu- PLAT=qemu BL33=/usr/lib/u-boot/qemu_arm64/u-boot.bin all fip
cd build/qemu/release
python3 - <<'PY'
from pathlib import Path
bl1 = Path('bl1.bin').read_bytes()
assert len(bl1) <= 0x40000
Path('course-flash.bin').write_bytes(bl1.ljust(0x40000, b'\0') + Path('fip.bin').read_bytes())
PY
qemu-system-aarch64 -machine virt,secure=on,virtualization=on -cpu cortex-a57 -m 1024M -nographic -monitor none -nic none -bios course-flash.bin
```

### 검증 기준

경로 A에서 128MiB RAM은 0x40000000부터 0x47ffffff까지다. 경로 B에서는 BL1·BL2·BL31의 실행 흔적을 찾아 앞의 콘솔과 대조한다. 표시되는 로그의 양은 펌웨어 빌드 설정에 따라 다르다. QEMU는 물리 DDR 훈련 절차를 재현하지 않는다.

### 문제 해결

경로 B에서 U-Boot까지 못 가면 BL33 원본 경로, FIP 존재 여부, 파일 오프셋 0x40000을 확인한다. 경로 A에서 부팅 매체를 찾지 못할 때는 재시작 후 카운트다운 중 Enter를 누른다.

[U-Boot의 QEMU용 TF-A 구성](https://docs.u-boot.org/en/latest/board/emulation/qemu-arm.html)
