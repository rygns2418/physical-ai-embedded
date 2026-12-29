# ARM64 임베디드 리눅스 구축과 플랫폼 드라이버 개발

## 상위 컴퓨터의 역할

앞서 만든 STM32 보드는 두 관절의 각도를 계속 계산한다. 같은 보드를 길이가 다른 로봇 팔에 옮겨 달면 충돌을 피하기 위해 허용 각도를 줄여야 할 수 있다. 그래서 관절의 움직임을 계산하는 일과 로봇마다 달라지는 제한값을 관리하는 일을 나눈다. 후자는 제어 보드로 명령을 보내는 컴퓨터에 맡긴다. 여기서는 이 컴퓨터를 **상위 컴퓨터**라 부르고, PC 안에서 QEMU로 만들어 리눅스를 실행한다. 마지막 단계에서는 같은 커널 위에 학습한 동작 모델을 추가한다.

개발 PC에서 ARM64용 실행 파일을 만드는 교차 컴파일러와 QEMU 가상 보드 `virt`를 사용한다. 리눅스가 이미 지원하는 가상 SoC를 대상으로, 필요한 커널 구성과 장치 트리, 플랫폼 드라이버를 작성하는 이식 과정이다.

## 실습 06 · TF-A와 U-Boot를 거치는 ARM64 부팅 과정

앞서 올린 Zephyr는 NUCLEO에 그대로 둔다. 별도의 PC 창에서 펌웨어와 리눅스 빌드를 진행한다. TF-A 2.12.0은 소스에서 빌드한다. BL33으로 넣는 ARM64 virt용 U-Boot는 Ubuntu 패키지에서 가져온다. Linux는 6.12 전용 사본으로 작업한다. 모든 명령의 출발점은 `platform`이다. 아래 다운로드는 전용 디렉터리가 비어 있을 때 한 번만 한다.

```bash
sudo apt update
sudo apt install git build-essential flex bison libssl-dev libelf-dev bc \
  gcc-aarch64-linux-gnu binutils-aarch64-linux-gnu libc6-dev-arm64-cross \
  qemu-system-arm device-tree-compiler u-boot-qemu curl xz-utils python3
mkdir -p "$HOME/src"
git clone --depth 1 --branch v2.12.0 https://github.com/ARM-software/arm-trusted-firmware.git "$HOME/src/arm-trusted-firmware"
curl -fL https://www.kernel.org/pub/linux/kernel/v6.x/linux-6.12.tar.xz -o "$HOME/src/linux-6.12.tar.xz"
tar -C "$HOME/src" -xf "$HOME/src/linux-6.12.tar.xz"
```

```bash
export TFA_SRC="$HOME/src/arm-trusted-firmware"
export UBOOT=/usr/lib/u-boot/qemu_arm64/u-boot.bin
export KERNEL_SRC="$HOME/src/linux-6.12"
bash linux/chain.sh build
bash linux/chain.sh loader
```

자동 부팅 카운트가 보이면 Enter로 멈추고 `bdinfo`와 `printenv fdtcontroladdr`를 실행한다. BL1이 BL2의 실행을 시작하고, BL2가 BL31과 BL33을 준비한다. BL31은 EL3에서 서비스를 마련한 뒤 일반 실행 환경으로 넘긴다. 이때 U-Boot 프롬프트까지 왔다면 아직 커널을 시작하기 전이다. Ctrl+A를 누른 뒤 X를 눌러 종료한다.

| 구성 | 주소와 역할 |
| --- | --- |
| 가상 플래시 | BL1은 0x0, FIP는 0x40000이다. FIP 안에 BL2, BL31과 BL33이 들어간다. |
| ARM64 DRAM | 0x40000000부터 1 GiB다. 마지막 바이트는 0x7fffffff다. |
| U-Boot | TF-A 2.12.0의 이 구성에서 BL33 최초 적재 주소는 0x60000000이다. 256 MiB 기계로는 이 위치에 닿지 않는다. |
| 리눅스 Image | 0x42000000에 적재한다. 초기 파일시스템까지의 간격은 96 MiB다. |
| 초기 파일시스템 | 0x48000000에서 시작한다. booti에는 파일의 실제 바이트 수를 넘긴다. |

LK는 같은 단계에 둘 수 있는 다른 부트로더의 사례다. 이 과정의 U-Boot 다음에 LK가 실행되는 구조는 아니다. 별도 실행은 [리눅스 설치와 실행](../linux/README.md)의 마지막 부분을 참고한다.

## 실습 07 · PREEMPT_RT 리눅스 커널과 초기 파일시스템 빌드

리눅스 소스는 일반 개발 작업과 분리한 전용 사본을 사용한다. 빌드 스크립트는 drivers/misc에 실습용 book_limit.c와 Makefile 항목 한 줄을 추가한다. 다른 내용의 기존 파일은 덮어쓰지 않는다. 아래와 같이 커널과 초기 파일시스템을 각자 만든다.

```bash
bash linux/build.sh kernel
bash linux/build.sh root
grep -E '^CONFIG_(PREEMPT_RT|HZ|OF|SERIAL_AMBA_PL011_CONSOLE)=' linux/out/kernel/.config
file linux/out/kernel/arch/arm64/boot/Image linux/out/init
```

Linux 6.12의 이 ARM64 구성에서는 Kconfig에서 PREEMPT_RT를 활성화한다. CONFIG_HZ=1000은 커널의 틱 설정이다. 사용자 프로그램이 매 밀리초마다 정확히 실행된다는 뜻으로 해석하면 안 된다. 다음 실습에서는 실제 요청에 걸린 시간을 따로 측정한다.

## 실습 08 · 디바이스 트리 오버레이를 이용한 장치 설정

`linux/limit.dtso`에서 book-axis 노드를 작성한다. 두 가지 부팅 경로를 비교한다. 빠른 직접 부팅은 256 MiB virt이고, 펌웨어 실습은 보안 실행 환경과 가상화 확장을 켠 1 GiB virt다. 서로 다른 기계의 기본 DTB를 섞으면 잘못된 메모리 범위나 주변장치가 커널에 전달될 수 있다. 같은 오버레이를 각 경로에서 추출한 기본 트리에 별도로 적용한다.

```bash
bash linux/build.sh dtb
bash linux/chain.sh dtb
fdtget -t u linux/out/chain.dtb /book-axis book,limit-mrad
```

## 실습 09 · 리눅스 플랫폼 드라이버와 sysfs를 통한 설정 전달

```bash
python3 check.py 3
grep -E 'BL2: Loading|U-Boot 20|Starting kernel|PREEMPT_RT|probe limit|READY AP' linux/out/chain.log
```

검사기는 먼저 직접 커널을 시작해 명령 처리 규칙을 시험하고, 이어서 TF-A → U-Boot → Image → /init의 순서로 같은 시험 입력을 보낸다. 부트로더에서 직접 실행하려면 아래 명령을 쓰고, 시작할 때 출력된 setenv와 booti 두 줄을 복사해 U-Boot 프롬프트에 입력한다. fdtcontroladdr는 U-Boot가 사용하는 장치 트리의 주소다. `READY AP 800`이 보이면 `P 1 900`을 보내고 `C 1 800`을 확인한다. 이 대화형 실행은 60초 후 종료된다.

```bash
timeout 60s bash linux/chain.sh run
```

## 장치 트리 속성이 제어 명령으로 바뀌는 과정

[리눅스의 플랫폼 장치와 드라이버](https://docs.kernel.org/6.12/driver-api/driver-model/platform.html)에서 설명하는 연결 과정을 이 프로젝트에 적용해 보자. `linux/limit.dtso`에 지정한 관절 범위는 정수 800이다. 커널은 `compatible` 속성으로 드라이버를 연결한다. `linux/book_limit.c`의 probe 함수가 그 값을 읽어 장치별 속성을 등록한다. `linux/init.c`의 첫 프로세스는 sysfs를 마운트하고 `limit_mrad`를 읽는다.

예를 들어 상위 프로그램이 `P 7 1050`을 보내면 리눅스는 순번을 보존하면서 `C 7 800`을 보낸다. 제어기가 회신한 위치는 그대로 상위 계층에 전달한다. 운영체제에서 바꾼 값과 관절이 실제로 도달한 위치는 이처럼 구분할 수 있다.

```bash
fdtget -t s linux/out/book.dtb /book-axis compatible
fdtget -t u linux/out/book.dtb /book-axis book,limit-mrad
aarch64-linux-gnu-readelf -h linux/out/init | grep Machine
timeout 30s bash linux/run.sh
```

`READY AP 800`이 나타난 뒤 `P 7 1050`을 입력하고 Enter를 누른다. 터미널이 줄바꿈을 CR로만 전송하면 Ctrl+J로 LF를 보낸다. 이 단독 실행에는 MCU가 연결되지 않으므로 `C` 행까지만 보인다. 자동 실행을 선호하면 `smoke.py`에서 같은 처리를 관찰한다. 위 명령은 직렬 포트를 연 후 30초 안에 자동으로 종료된다.

## 제품별 구성 실습

두 번째 제품의 구동 범위가 ±500 mrad라고 가정한다. 소스와 이미지를 다시 만들지 않고 장치 트리를 따로 생성해 보자. `EXPECT_LIMIT`은 시험기의 예상값이다. 리눅스가 적용하는 수치는 DTB에 들어 있다.

```bash
cp linux/out/book.dtb linux/out/product500.dtb
fdtput -t u linux/out/product500.dtb /book-axis book,limit-mrad 500
DTB="$PWD/linux/out/product500.dtb" EXPECT_LIMIT=500 python3 linux/smoke.py
python3 linux/smoke.py
```

첫 실행에서는 ±500, 두 번째에서는 ±800까지 명령을 전달한다. 같은 선택을 코드 상수로 구현했다면 제품마다 어느 파일을 다시 빌드해야 했을지 생각해 보자. 반대로 관절의 순간 위치를 DTB에 적지 않는 이유도 설명할 수 있어야 한다. 기기 구성과 실행 중 변하는 상태는 수명이 다르다.

## 다음 단계에서 사용할 인터페이스

기본 `book.dtb`, `root.cpio`, `Image`를 같은 출력 트리에 유지한다. 다음 단계에서 호스트가 두 UART를 중계하고 리눅스가 변환한 명령을 2단계의 Zephyr에 전달한다. 사용자 공간이 어떤 규약으로 장치를 다루는지 명확하면 후속 학습 모델은 커널을 다시 빌드하지 않고도 교체할 수 있다.

[Bootlin의 Embedded Linux 과정](https://bootlin.com/training/embedded-linux/)에서 도구 준비, 부트로더, 커널과 루트 파일시스템의 관계를 더 살펴볼 수 있다. [커널 드라이버 과정](https://bootlin.com/training/kernel/)은 보드 위에서 장치를 연결하고 사용자 공간까지 이어지는 경로를 다룬다.

[다음 단계 · 실시간 통신과 위치 제어](feedback.md)