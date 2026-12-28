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

window.FIELD[3]={
 title:'두 펌웨어의 리셋 주소와 메모리 사용량 비교',env:'01–03단원의 platform 폴더와 GNU Arm 도구',aim:'같은 STM32에 올릴 두 ELF를 비교한다. C 코드가 달라질 때 초기 스택과 리셋 함수 주소 중 어느 쪽이 달라질 수 있는지 설명한다.',
 steps:[
 ['벡터 두 개 읽기','플래시 첫 워드와 그 다음 워드를 리틀 엔디언으로 해석한다.',`for image in boot uart; do
  arm-none-eabi-objdump -s -j .vectors bare/build-f103/$image.elf
done`],
 ['함수 주소와 비교','reset 심벌의 주소와 두 번째 워드의 차이를 구한다.',`arm-none-eabi-nm -n bare/build-f103/boot.elf | grep -E 'reset|stack_top'
arm-none-eabi-size bare/build-f103/*.elf`],
 ['링커 스크립트 읽기','초기화할 변수와 0으로 지울 변수의 경계가 어떻게 정해지는지 찾는다.',`cat bare/memory.ld bare/sections.ld
arm-none-eabi-readelf -l bare/build-f103/boot.elf`]],
 verify:'초기 스택은 0x20005000이다. 리셋 벡터의 최하위 비트는 Thumb 상태를 지정한다. 코드가 달라지면 심벌의 배치도 바뀔 수 있다.',
 fix:'첫 주소가 0이면 다른 가상 기계용 ELF를 열었는지 확인한다. 기판에는 build-f103의 이미지만 사용한다.',
 link:['ST · STM32F103RB 데이터시트','https://www.st.com/resource/en/datasheet/stm32f103rb.pdf']};
window.FIELD[4]={
 title:'USART2 속도와 두 축의 전송 예산',env:'04단원의 프로토콜 · Python 3 · 추가 부품 없음',aim:'보드의 분주값과 직렬 프레임의 길이가 상위 제어기와 주고받을 수 있는 양을 어떻게 정하는지 계산한다.',
 steps:[
 ['분주값 결정','초기 HSI 8 MHz에서 115200에 가장 가까운 분주 정수를 찾는다.',`python3 - <<'PY'
for clock in (8000000, 32000000):
    d = round(clock / 115200)
    baud = clock / d
    print(clock, d, round(baud,2), round((baud/115200-1)*100,3))
PY`],
 ['명령 길이와 소요 시간','8N1에서 바이트당 열 비트다. 최대 길이의 정상 명령과 응답을 축당 한 번씩 순서대로 보낸다.',`python3 - <<'PY'
size = len("C 2147483647 -800\\n") + len("S 2147483647 -800 -800 18446744073709551615 OK\\n")
for count in (1,2,4,8):
    ms = size*count*10/115200*1000
    print(count, size, round(ms,2), round(40-ms,2))
PY`],
 ['실제 바이트와 대조','C 함수가 응답을 만드는 곳을 찾아 어느 필드의 자릿수가 달라지는지 확인한다.',`grep -A32 'size_t reply_text' mcu/src/control.c`]],
 verify:'분주 정수는 69와 278이다. 두 축을 전송하는 이론 시간은 약 11.28 ms다. 여덟 축에서는 약 45.14 ms로 40 ms를 넘는다.',
 fix:'직렬 포트의 설정 속도와 PC가 한 줄을 통째로 읽는 간격은 구분한다. 줄바꿈 LF를 포함했는지 확인한다.',
 link:['ST · STM32F1 레퍼런스 매뉴얼','https://www.st.com/resource/en/reference_manual/rm0008-stm32f101xx-stm32f102xx-stm32f103xx-stm32f105xx-and-stm32f107xx-advanced-armbased-32bit-mcus-stmicroelectronics.pdf']};
window.FIELD[5]={
 title:'공식 보드 정의와 직접 작성한 BSP 비교',env:'같은 NUCLEO-F103RB · Zephyr 4.2.0 · 두 개의 빌드 폴더',aim:'같은 애플리케이션을 기존 보드 정의와 실습 보드 정의로 빌드하고 어떤 설정이 C 파일 밖으로 분리됐는지 살펴본다.',
 steps:[
 ['비교 대상 만들기','5단원의 작업 환경을 활성화하고 platform 폴더에서 공식 보드용 빌드를 만든다. 기판에 기록할 필요는 없다.',`west build -p always -b nucleo_f103rb -d mcu/build-stock mcu`],
 ['클록과 직렬 장치','두 최종 설정에서 동일한 것과 달라진 것을 찾는다.',`for dir in mcu/build-stock mcu/build-f103; do
  grep -E 'joint-uart|usart2:|clock-frequency' "$dir/zephyr/zephyr.dts" | head -18
  grep -E '^CONFIG_(BOARD|SYS_CLOCK_HW_CYCLES_PER_SEC|SYS_CLOCK_TICKS_PER_SEC)=' "$dir/zephyr/.config"
done`],
 ['기록 전 검사','직접 작성한 보드에서 표준 입출력과 프로토콜이 충돌하지 않는지 확인한다.',`python3 check.py 2`]],
 verify:'공식 보드는 외부 8 MHz 클록을 이용해 72 MHz로 구성한다. 이 실습의 axis_f103은 내부 8 MHz를 2로 나누고 16을 곱해 64 MHz를 쓴다. 둘 다 1초 1000틱이며 통신 경로는 USART2다.',
 fix:'프리스틴 빌드로 보드 캐시를 분리한다. 다른 보드용 오버레이가 같이 적용됐다면 빌드 명령과 CMake 캐시의 DTC_OVERLAY_FILE을 확인한다.',
 link:['Zephyr 4.2.0 · 공식 NUCLEO-F103RB DTS','https://github.com/zephyrproject-rtos/zephyr/blob/v4.2.0/boards/st/nucleo_f103rb/nucleo_f103rb.dts']};
