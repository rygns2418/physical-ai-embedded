# 컴파일은 성공했는데 출하용 이미지에서 보정표가 사라진 이유

공장 검사기는 기기가 켜지기 전에 펌웨어 파일에서 보정 상수를 읽는다. 개발용 파일에는 표가 있지만 용량을 줄인 릴리스 파일에서는 표를 찾지 못한다. 실행 중 UART 메시지는 정상이다. 빌드 산출물을 단계별로 비교해 데이터가 처음 사라진 지점을 찾고, 같은 결함을 다음 빌드에서 자동으로 막는다.

## 파일을 읽는 주체를 설계에 포함한다

보정표를 읽는 주체가 펌웨어 안의 함수라면 그 함수에서 표를 가리키는 참조를 남길 수 있다. 외부 검사기가 플래시를 직접 읽을 때는 프로그램 안에 그런 참조가 전혀 없을 수 있다. 하드웨어가 첫 벡터를 읽는 상황도 비슷하다. 외부에서 소비하는 데이터는 시작 주소, 바이트 순서, 크기, 버전과 보존 규칙을 따로 문서화한다.

## 컴파일러가 남긴 증거부터 확인한다

소스의 각 변수가 반드시 목적 파일에 독립된 공간을 차지하는 것은 아니다. 다른 파일에서 보이지 않는 상수가 사용되지 않거나 값이 명령 안으로 들어가면 원래 표가 없어질 수 있다. GCC의 section 속성으로 보정표의 입력 섹션 이름을 .calib로 정하고 used 속성으로 사용 흔적이 없어도 목적 파일에 내보내도록 요청한다. 먼저 cal.o에서 그 여섯 바이트를 확인한다.

## 링커가 판단하는 사용 여부

링커는 여러 목적 파일에서 가져온 입력 섹션을 모아 실행 파일의 출력 섹션에 배치한다. GNU ld에서 --gc-sections를 켜면 진입 심벌이 든 섹션처럼 유지해야 할 출발점에서 다른 섹션으로 이어지는 참조를 따라간다. 이때 재배치 정보는 나중에 확정할 대상 주소를 어디에 넣어야 하는지 알려 주는 연결 기록이다. 연결이 없는 .calib는 목적 파일에 있더라도 최종 링크에서 제거될 수 있다.

## 무엇을 어느 단계에서 고칠까

목적 파일에 값이 없다면 컴파일 조건과 선언을 먼저 확인한다. 목적 파일에는 남고 최종 ELF에서만 사라진다면 제거 목록과 링크 지도를 비교한다. 이 예에서는 링커 스크립트에 KEEP(*(.calib))를 넣어 해당 입력 섹션만 보존한다. 전체 제거 최적화를 꺼서 우연히 표가 남도록 하면 어떤 다른 코드까지 함께 포함될지 통제하기 어렵다.

## 보존과 배치를 별도 요구사항으로 다룬다

KEEP은 다음 빌드에도 같은 주소에 놓이도록 고정해 주지 않는다. 복구 도구가 절대 주소를 읽는다면 별도 영역을 예약하고 크기와 주소를 링크 시 검증해야 한다. 반대로 공장 도구가 ELF 섹션을 이름으로 찾는다면 주소를 유연하게 배치할 수 있다. 배포 형식이 헤더 없는 바이너리라면 파일 오프셋 계산과 최종 패키지에 담긴 실제 바이트까지 확인한다.

## 근거 읽기

```text
/* 실습용 cal.c · 대상은 리틀 엔디언 Arm GCC */
__attribute__((section(".calib"), used))
static const unsigned short table[] = {0x1122, 0x3344, 0x5566};

/* map.ld 복사본의 SECTIONS 안, .text 뒤와 .data 앞에 추가할 한 줄 */
.calib : { KEEP(*(.calib)) } > CODE

# 실험 명령 · exercises/03의 별도 작업 사본에서 실행
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -Os -c cal.c -o cal.o
arm-none-eabi-objdump -s -j .calib cal.o
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -Og -ffreestanding -fno-builtin -nostdlib -c start.c -o startup.o
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -nostdlib -T map.ld -Wl,--gc-sections,--print-gc-sections,-Map=drop.map startup.o cal.o -o drop.elf
arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -nostdlib -T keep.ld -Wl,--gc-sections,-Map=keep.map startup.o cal.o -o keep.elf
arm-none-eabi-objdump -h drop.elf
arm-none-eabi-objdump -s -j .calib keep.elf
```

위 자료는 세 종류의 입력으로 나뉜다. 첫 두 선언 줄은 cal.c에 두고, 기존 map.ld를 keep.ld로 복사해 복사본에만 .calib 배치 규칙을 추가한다. 나머지는 셸 명령이다. 16비트 원소 세 개의 크기는 6바이트이며 낮은 주소부터 22 11 44 33 66 55가 보여야 한다. 링크 지도에 .calib라는 이름이 한 번 보였다고 성공으로 판정하면 제거된 입력 목록과 혼동할 수 있다.

## 응용 실험

두 링크 모두 기존 .vectors의 KEEP 규칙을 유지한다. cal.o와 keep.elf에서는 여섯 바이트가 일치하고 drop.elf에는 .calib 출력 섹션이 없어야 한다. 다음으로 배열에 원소 하나를 보태고 keep.ld의 SECTIONS 안에 ASSERT(SIZEOF(.calib) == 6, "calib size")를 추가한다. 크기가 8바이트로 바뀌어 링크가 실패하면 형식 변경을 잡은 것이다. 이 시험은 파일 분석까지만 수행한다.

### 실행 검사는 모두 통과했다. 이 문제를 출시 차단 사유로 볼 수 있는가?

공장 검사기가 보정표를 읽어야 한다는 요구가 있다면 차단한다. UART 출력이 정상이란 사실은 시작 코드가 실행됐다는 근거다. 외부 소비자가 데이터 형식을 해석할 수 있는지는 별도 인수 시험 항목으로 유지한다.

### 변수를 volatile로 바꾸면 외부에서 계속 읽을 수 있는가?

volatile은 프로그램이 수행하는 접근을 컴파일러가 어떻게 취급할지와 관련된다. 외부 장치의 읽기 경로가 링커의 참조 그래프에 생기는 것은 아니다. 해당 단계에서 소실됐다는 증거에 맞춰 방출 속성, 링크 규칙과 패키징 검사를 적용한다.

### 보정표를 추가했더니 부팅 뒤 초기값까지 틀렸다. 어디를 비교하겠는가?

코드 쪽에 저장한 .data 초깃값의 위치가 이동했을 가능성이 있다. 링크 지도에서 LOADADDR(.data)로 만든 data_rom 심벌을 확인하고 시작 코드가 예전 고정 주소를 사용하지 않는지 본다. 다음 단원에서 센서를 보정할 때도 실제 읽은 계수와 배포 파일의 버전을 함께 기록한다.

## 참고 강의와 원문

- [GCC 13.2 · Common Variable Attributes, section과 used](https://gcc.gnu.org/onlinedocs/gcc-13.2.0/gcc/Common-Variable-Attributes.html) · 목적 파일에 변수를 내보내는 속성과 배치할 입력 섹션을 정하는 속성을 구분했다.
- [GNU ld · Options, --gc-sections와 --print-gc-sections](https://sourceware.org/binutils/docs/ld/Options.html) · 진입점에서 재배치 참조를 따라가는 제거 규칙과 제거 목록 확인 방법을 적용했다.
- [GNU ld · Input Section and Garbage Collection](https://sourceware.org/binutils/docs/ld/Input-Section-Keep.html) · 지정한 입력 섹션만 유지하는 KEEP 사용법을 참고했다.
