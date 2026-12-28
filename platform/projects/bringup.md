# 두 제품의 부팅 환경 만들기

## 목표와 준비

- 가상 제품 A는 ±800 mrad, B는 ±400 mrad로 제한한다. Linux 부팅 시점과 Zephyr 빌드 시점의 설정을 각각 검증한다.
- 01~03단원의 정수·UART, 04~05단원의 타이머, 06~09단원의 부트 체인·드라이버를 연결한다.
- Ubuntu 24.04에 linux와 mcu의 README대로 도구를 준비한다. 전용 사본의 platform에서 KERNEL_SRC를 Linux 6.12 소스 경로로 지정한다.

## 제품 설정을 분리한다

- mcu/src/control.h의 enum 앞에 다음 코드를 추가하고 `JOINT_MAX = 1000,`을 `JOINT_MAX = BOARD_LIMIT,`으로 교체한다. 호스트 시험은 기존 값을 유지한다.

```c
#ifdef __ZEPHYR__
#include <zephyr/devicetree.h>
#define BOARD_LIMIT DT_PROP(DT_PATH(zephyr_user), travel_limit_mrad)
#else
#define BOARD_LIMIT 1000
#endif
```

- 공통 UART 설정에 제품별 오버레이를 추가한다. Linux는 같은 Image를 쓰고 book_limit.c가 읽는 DTB의 한계값만 바꾼다. 전용 build-800과 build-400 폴더는 초기화된다.

```bash
. "$HOME/pai-west42/bin/activate"
export ZEPHYR_BASE="$HOME/pai-z42/zephyr"
export OUT="$PWD/linux/out"
bash linux/build.sh
for n in 800 400; do
  echo "/ { zephyr,user { travel-limit-mrad = <$n>; }; };" > "mcu/$n.overlay"
  west build -p always -b qemu_cortex_m3 -d "mcu/build-$n" mcu -- \
    -DEXTRA_DTC_OVERLAY_FILE="$PWD/mcu/$n.overlay"
  grep travel-limit "mcu/build-$n/zephyr/zephyr.dts"
  cp "$OUT/book.dtb" "$OUT/$n.dtb"
  fdtput -t u "$OUT/$n.dtb" /book-axis book,limit-mrad "$n"
  DTB="$OUT/$n.dtb" EXPECT_LIMIT=$n python3 linux/smoke.py
done
```

## 교차 시험

- trial은 한 줄씩 실행한다. READY 후 1200, 첫 HOLD 후 -1200을 입력하고 다음 HOLD 후 Ctrl+D로 종료한다.

```bash
trial() {
  DTB="$OUT/$1.dtb" python3 run.py --stdio \
    --elf "mcu/build-$2/zephyr/zephyr.elf" --trace "$1-$2.csv"
}
trial 800 800
trial 400 400
trial 800 400
trial 400 800
```

| Linux와 MCU | 첫 C 목표 | 첫 S 적용값과 상태 | 첫 HOLD 위치 |
|---|---|---|---|
| A와 A | 800 | 800 OK | 596 |
| B와 B | 400 | 400 OK | 400 |
| A와 B | 800 | 400 LIMIT | 400 |
| B와 A | 400 | 400 OK | 400 |

실습 소스의 `samples/800-800.csv`, `samples/400-400.csv`, `samples/800-400.csv`, `samples/400-800.csv`는 두 QEMU를 함께 실행한 통신 기록이다. 파일명은 Linux, MCU 순이다. 각 행은 호스트의 경과 시간(ms), 송신자, 메시지로 구성된다. 첫 명령에 이어 반대 방향으로 움직일 때는 출발점이 어디인지 먼저 찾아보자.

예를 들어 B와 A의 첫 응답은 B와 B처럼 `400 OK`다. Linux가 이미 요청을 400으로 줄였으므로 800까지 허용하는 MCU도 이 명령을 그대로 받는다. 제품 설정을 구분하려면 명령 응답과 함께 부팅 때 사용한 DTB와 빌드 결과의 `zephyr.dts`를 확인한다.

## 움직임과 부팅 문제 해결

- 150 ms째에는 만료를 먼저 처리하므로 이동 가능한 거리는 149 × 4 = 596 mrad다. 다음 명령은 시작 위치가 달라진다.
- DTB 복사본에 `fdtput -t s 파일 /book-axis status disabled`를 적용한다. DTB 변수로 지정해 `timeout 10s bash linux/run.sh`로 부팅한다. Linux 로그는 보이지만 속성 열기 오류가 나고 READY AP가 없어야 한다. 첫 로그도 없으면 콘솔부터 점검한다.
- 새 제품 C의 동작 범위를 ±600 mrad로 정해 보자. 같은 커널 이미지에 새 DTB를 연결하고 MCU 설정을 바꾼다. 처음 150 ms 동안 596까지만 이동하더라도 명령의 적용값은 600이어야 한다. 목표와 현재 위치가 왜 다른지 두 값을 나란히 읽어 보자.

## 설계 검토

- 제품 C를 추가할 때 기존 A와 B의 설정을 덮어쓰지 않으려면 소스와 빌드 디렉터리를 어떻게 나누면 좋을까?
- 두 제품에서 MCU의 UART는 같아도 ELF를 다시 빌드해야 하는 이유는 무엇인가?
