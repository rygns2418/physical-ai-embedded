# 03 · 펌웨어 개발

컴파일된 실행 파일에서 첫 명령의 주소를 찾고, 전역 변수가 준비되어 주 루프가 시작되기까지의 메모리 변화를 추적한다. 마지막에는 실행 기록을 근거로 스택 예산을 검토한다.

## 기본 실습

내장 편집기에서 실행하거나 Python 3.12 이상으로 각 파일을 따로 실행한다.

### 1. 크로스 빌드와 ELF

빌드 단계별 산출물을 구별하고 ELF 헤더에서 실행 대상의 단서를 찾는다.

[ELF 헤더 앞부분 해독](./lesson_03-01.py)

헤더의 처음 20바이트만 만든 교육용 자료다. 매직과 데이터 인코딩을 확인하고 두 파일의 대상을 출력한다.

```sh
python lesson_03-01.py
```

예상 출력

```text
32 Arm
64 AArch64
```

마지막 읽기에서 e_machine 대신 head[16:18]을 읽고 숫자를 출력하면 두 번 모두 파일 형식 값 2가 나온다.

바이트 순서를 big으로 읽으면 첫 코드가 10240으로 바뀌어 표 조회에 실패한다. 인코딩 필드 1을 먼저 확인하고 little로 되돌린다.

### 2. 링커 스크립트와 메모리 배치

섹션별 적재 주소와 실행 주소를 그려 보고 플래시와 SRAM 사용량을 따로 계산한다.

[두 주소를 가진 섹션 배치하기](./lesson_03-02.py)

정렬 후 .data의 플래시와 SRAM 위치를 계산하고 그 뒤에 .bss 80바이트를 배치한다.

```sh
python lesson_03-02.py
```

예상 출력

```text
0x8000068 0x20000000 0x2000000c
116 92
```

data_size를 13으로 바꾸면 플래시 사용량은 117바이트, SRAM 사용량은 96바이트가 된다. .bss 직전에 3바이트가 추가된다.

시작 주소를 나눠 내림하면 .data가 코드의 마지막 바이트를 덮는다. 배치 후 이전 섹션의 끝 경계가 다음 섹션의 시작 이하인지 검사한다.

### 3. 벡터 테이블과 리셋

Cortex-M3의 초기 스택 포인터와 리셋 벡터를 구분하고 첫 분기 이전의 이상을 진단한다.

[부팅 전 벡터 검사기](./lesson_03-03.py)

128KiB 플래시와 20KiB SRAM을 가정한다. 이 프로젝트에서는 초기 SP에 8바이트 정렬을 요구한다. 올바른 벡터와 두 종류의 결함을 비교한다.

```sh
python lesson_03-03.py
```

예상 출력

```text
True True 0x8000100
False True 0x8000100
True False 0x8000100
```

첫 리셋 벡터를 0x08020001로 바꾸면 Thumb 비트가 있어도 플래시 범위 검사에서 실패한다.

유효한 상한을 sp < 0x20005000으로 쓰면 빈 스택의 끝 경계까지 거부한다. 첫 기록 전에 SP가 내려간다는 조건을 확인한다.

### 4. C 런타임 초기화

리셋 핸들러에서 .data 복사와 .bss 초기화가 필요한 이유를 메모리 덤프로 설명한다.

[리셋 전후 RAM 덤프 비교](./lesson_03-04.py)

앞의 2바이트는 .data, 다음 4바이트는 .bss, 마지막 2바이트는 유지 영역으로 지정한다. 서로 다른 초기 패턴에서도 동일한 전역 변수가 만들어지는지 본다.

```sh
python lesson_03-04.py
```

예상 출력

```text
2a00000000005555 42
2a0000000000aaaa 42
```

초기값을 00 01로 바꾸면 두 경우 모두 첫 정수가 256으로 변한다. 뒤쪽 유지 영역에는 영향이 없다.

ram[2:6]에 bytes(5)를 넣으면 파이썬은 배열을 늘려 길이 검사가 실패한다. 실제 메모리에서는 이웃 영역을 덮을 위험이 있으므로 끝 경계와 복사 길이를 맞춘다.

### 5. 베어메탈 상태 기계

대기 시간을 상태와 시각으로 나타내고 카운터가 한 바퀴 도는 상황에서도 경과 시간을 계산한다.

[랩어라운드를 넘는 측정 대기](./lesson_03-05.py)

완료 신호는 ready_at의 한 틱 동안만 높다. 이 예제에서는 세 후보 모두 조회 시각에 맞춰 도착한다. 완료가 기한과 같은 틱에 보이면 성공으로 판정한다. 매 호출에서 한 번만 상태를 검사한다.

```sh
python lesson_03-05.py
```

예상 출력

```text
3 3 9 ready
4 4 10 ready
6 4 10 timeout
```

기한을 12틱으로 늘리면 세 번째 측정도 6에서 경과 12틱으로 완료된다.

나머지 연산을 삭제하면 카운터가 0을 지난 후 경과 시간이 음수가 된다. 실제 C에서는 카운터 폭과 정수 승격을 확인하고 의도한 부호 없는 폭으로 결과를 변환한다.

### 6. 메모리 예산과 디버깅

동시에 존재하는 호출 프레임을 계산하고 실행 기록으로 메모리 부족 가설을 검토한다.

[호출 경로별 여유 공간](./lesson_03-06.py)

경로별로 동시에 활성화되는 프레임만 더한다. 인터럽트 예산 96바이트는 하드웨어 저장과 핸들러 사용량을 합한 가정값이다.

```sh
python lesson_03-06.py
```

예상 출력

```text
main/filter 352 160
main/log 480 32
main/log/format 560 -48
```

format의 크기를 24로 줄이면 마지막 경로는 504바이트로 8바이트가 남는다. 예외 중첩 가능성이 남아 있는지 추가로 검토한다.

모든 함수 크기를 합치면 filter가 log 실행 중에도 남는다고 가정한 셈이다. 호출과 복귀 지점에서 스택이 어떻게 바뀌는지 먼저 그린다.

### 7. 링 버퍼와 되감기는 인덱스

고정된 배열을 순환 큐로 사용하고, 여러 번 경계를 넘어도 데이터 순서와 손실 집계가 맞는지 검증한다.

[경계를 넘어도 순서가 유지되는지 검사](./lesson_03-07.py)

문자는 삽입 요청이고 -는 한 번의 꺼내기다. 빈 큐에서 읽으려 한 횟수와 가득 찬 큐에 입력한 문자를 따로 기록한다.

```sh
python lesson_03-07.py
```

예상 출력

```text
('ABCEF', 'D', 1, 1, 1)
('ABCDEF', '', 0, 1, 1)
```

문자열 앞에 -를 하나 붙인다. 각 결과에서 빈 큐 읽기만 1회 늘고 읽은 문자열과 손실 문자는 그대로다.

크기 5에서도 다음 위치를 (head + 1) & (n - 1)로 계산하면 정상 동작하지 않는다. 비트 마스크로 나머지를 계산하는 최적화는 크기가 2의 거듭제곱인 경우에 적용한다.

### 8. 전원 차단 뒤 설정 복구

비휘발성 메모리에 기록하는 순서를 설계하고 쓰기 도중 어느 단계에서 끊겨도 이전 설정이나 완성된 새 설정을 선택하는지 시험한다.

[모든 쓰기 경계에서 재시작해 보기](./lesson_03-08.py)

4바이트 레코드를 구성하고 각 기록 단계 직후의 복구 결과를 구한다. 마지막에는 완료 표시가 남은 채 값 한 바이트만 달라진 사례를 검사한다.

```sh
python lesson_03-08.py
```

예상 출력

```text
0 (7, 20)
1 (7, 20)
2 (7, 20)
3 (7, 20)
4 (8, 25)
```

새 값 25를 250으로 바꾸고 기대 결과도 함께 바꾼다. 검사 합계 258은 1바이트로 2가 된다. 완료 표식 전까지는 이전 값 20을 사용한다.

표식 검사를 제거하면 3바이트만 기록했을 때도 후보가 채택돼 검사가 실패한다. 예제의 덧셈 검사는 단순한 오류 예시이며 실제 저장 장치의 무결성 기능과 내구성 시험을 대신하지 못한다.

## 설계 과제 · 업데이트 후에도 유지되는 설정 영역

연결 수업  01-03, 03-02, 03-04

펌웨어가 작은 칩에서 큰 칩으로 이식됐다고 하자. 이미지의 총크기만 보면 빈틈과 예약 구역을 놓친다. 시작점과 크기를 따로 기록한 배치표를 검증하면 디버거 연결 전에도 잘못된 빌드를 거를 수 있다.

플래시의 바이트 구간 [0, 256)에서 [224, 256)은 설정용이다. parts는 순서가 정해지지 않은 (시작, 길이) 목록이다. 시작은 4의 배수이고 길이는 양수여야 한다. 범위를 벗어나거나 겹치면 "BAD", 정상이면 [0, 224) 안의 미사용 바이트 총량을 반환하라.

[시작 코드와 시험](./design_03.py) · [참조 풀이](./solution_03.py)

함수를 완성하고 `python design_03.py`를 실행한다. 마지막 줄이 6/6 통과인지 확인한다.

### 힌트

앞선 구간의 끝과 다음 구간의 시작이 같으면 두 구간이 공유하는 바이트는 없다.

### 풀이 해설

정렬된 목록에서 매번 마지막 끝 주소를 갱신한다. 이 주소와 사용량은 다르다. 첫 번째 빈틈 사례는 마지막 주소가 24여도 실제 사용량은 13바이트다.

### 다른 조건에 적용하기

남은 합계가 32바이트면 32바이트 섹션을 항상 더 넣을 수 있을까?

16바이트 빈틈 두 곳뿐이면 연속 32바이트가 없다. 정렬 후 남는 최대 연속 구간도 보고한다. 실제 플래시 지우기 단위까지 고려해야 하는지도 확인한다.

## 확장 실습 · 리셋 벡터에서 첫 UART 출력까지

Ubuntu 24.04 또는 WSL2의 Ubuntu 24.04 · 빈 실습 폴더 · QEMU 8.2, MPS2 AN385

작은 펌웨어의 시작 주소와 데이터 초기화를 직접 구성한다. QEMU의 MPS2 메모리 주소를 쓰는 예제다. NUCLEO에 기록하지 않는다.

### 1. 도구 준비

2단원의 도구를 재사용한다.

```
sudo apt update
sudo apt install gcc-arm-none-eabi binutils-arm-none-eabi qemu-system-arm
```

### 2. map.ld

같은 이름으로 빈 실습 폴더에 저장한다.

[map.ld](./map.ld)

```
MEMORY {
  CODE (rx) : ORIGIN = 0x00000000, LENGTH = 256K
  RAM (rwx) : ORIGIN = 0x20000000, LENGTH = 64K
}
stack_top = ORIGIN(RAM) + LENGTH(RAM);
SECTIONS {
  .vectors : { KEEP(*(.vectors)) } > CODE
  .text : { *(.text*) *(.rodata*) } > CODE
  .data : {
    . = ALIGN(4); data_start = .; *(.data*) . = ALIGN(4); data_end = .;
  } > RAM AT>CODE
  data_rom = LOADADDR(.data);
  .bss (NOLOAD) : {
    . = ALIGN(4); bss_start = .; *(.bss*) *(COMMON) . = ALIGN(4); bss_end = .;
  } > RAM
}

```

### 3. start.c

같은 이름으로 빈 실습 폴더에 저장한다.

[start.c](./start.c)

```
/* Arm MPS2 AN385 in QEMU only. Freestanding Cortex-M3, no C library. */
typedef unsigned int u32;
extern u32 stack_top, data_rom, data_start, data_end, bss_start, bss_end;
static volatile u32 sequence = 41;
static volatile u32 ticks;
static void reset(void);
static void trap(void) { for (;;) {} }
__attribute__((section(".vectors"),used))
const u32 vectors[] = {(u32)&stack_top, (u32)reset, (u32)trap, (u32)trap};

static void put(char c) {
    volatile u32 *uart = (volatile u32 *)0x40004000u;
    while (uart[1] & 1u) {}
    uart[0] = (u32)c;
}
static void reset(void) {
    u32 *src = &data_rom;
    for (u32 *p = &data_start; p < &data_end; ++p) *p = *src++;
    for (u32 *p = &bss_start; p < &bss_end; ++p) *p = 0;
    volatile u32 *uart = (volatile u32 *)0x40004000u;
    uart[4] = 217;  /* BAUDDIV */
    uart[2] = 1;    /* TX enable */
    ticks++;
    sequence += ticks;
    for (const char *s="BOOT "; *s; ++s) put(*s);
    put('0' + sequence / 10);
    put('0' + sequence % 10);
    put('\n');
    while (1) __asm volatile("wfi");
}

```

### 4. 링크와 실행

코드 영역에 보관한 초깃값을 RAM에 복사한다. 표준 라이브러리가 없으므로 출력은 UART에 직접 쓴다. 마지막 대기는 3초 후 호스트가 끝낸다.

[run.sh](./run.sh)

```
set -eu
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -Og -g -ffreestanding -fno-builtin -nostdlib -T map.ld start.c -o demo.elf
arm-none-eabi-objdump -h demo.elf
arm-none-eabi-objdump -s -j .vectors demo.elf
timeout 3s qemu-system-arm -M mps2-an385 -display none -monitor none -serial stdio -kernel demo.elf || test "$?" -eq 124

```

### 5. 배치 추적

심볼 주소를 읽고 벡터 첫 두 워드를 리틀 엔디언으로 복원한다. sequence 초깃값을 40으로 바꾸고 다시 빌드한다.

```
arm-none-eabi-nm -n demo.elf
```

### 6. 디버깅 A · 리셋 직전에 멈추기

GDB가 없다면 Ubuntu 패키지 gdb-multiarch를 설치한다. demo.elf를 만든 폴더에서 다음 명령을 실행한다. 디버거는 로컬 루프백에서만 연결을 기다린다. -S가 있으므로 연결 전에는 UART가 조용하다.

```
qemu-system-arm -M mps2-an385 -display none -monitor none -serial stdio -kernel demo.elf -S -gdb tcp:127.0.0.1:24537
```

### 7. 디버깅 B · C 변수로 진입하기

다른 터미널에서 같은 폴더로 들어간다. 리셋 때의 SP와 PC를 첫 두 벡터와 비교하고 put에 진입했을 때 두 변수 값을 읽는다. 실험을 마치면 첫 터미널에서 Ctrl+C로 QEMU를 종료한다.

```
gdb-multiarch -nx -q -batch demo.elf \
  -ex 'target remote 127.0.0.1:24537' \
  -ex 'x/2wx 0' -ex 'info registers sp pc' \
  -ex 'break put' -ex 'continue' \
  -ex 'print sequence' -ex 'print ticks' -ex 'detach'
```

### 검증 기준

첫 번째 벡터는 0x20010000이다. 두 번째 워드의 최하위 비트는 Thumb 진입을 뜻한다. .data의 VMA는 RAM이며 LMA는 코드 쪽이다. 콘솔에 BOOT 42가 찍히고 초깃값을 바꾸면 BOOT 41이 찍힌다. timeout의 신호 15 메시지는 정상 종료 절차다. 원본을 GCC 13.2.1로 빌드했을 때 두 번째 워드가 0x27이고 첫 PC는 0x26이었다. put에서 sequence=42, ticks=1을 확인한다.

### 문제 해결

UART가 비어 있으면 .vectors가 0번지에 있는지, -M mps2-an385를 썼는지 확인한다. 이 예제는 리셋과 초기 예외만 둔다. 인터럽트를 추가하기 전에 전체 벡터 표와 해당 핸들러가 필요하다.

[QEMU MPS2 보드](https://www.qemu.org/docs/master/system/arm/mps2.html)
