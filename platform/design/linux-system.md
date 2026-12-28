# ARM64 임베디드 리눅스 구축

## 상위 컴퓨터의 역할

여러 축이 함께 움직이는 로봇에서는 각 MCU가 자기 관절을 주기적으로 갱신한다. 상위 컴퓨터는 제품에 맞는 운동 범위를 불러오고, 목표를 해석하고, 각 관절에 보낼 명령을 만든다. 이 단계에서 그 컴퓨터에 올릴 리눅스를 만든다. 마지막 단계에서는 같은 커널 위에 학습한 동작 모델을 추가한다.

개발 PC에서 ARM64용 실행 파일을 만드는 교차 컴파일러와 QEMU 가상 보드 `virt`를 사용한다. 리눅스가 이미 지원하는 가상 SoC를 대상으로, 필요한 커널 구성과 장치 트리, 플랫폼 드라이버를 작성하는 이식 과정이다.

## 부팅에 필요한 파일을 분리해서 설계하기

[리눅스 상세 실습서 1절](../linux/README.md)에 따라 전용 Linux 6.12 소스 트리와 교차 도구를 준비한다. 아래에서는 `platform` 폴더로 돌아와 실행한다. 실습용 ZIP에서는 `linux/limit.dtso`의 TODO 03을 채워야 DTB를 만들 수 있다. `book-axis` 노드에 드라이버와 일치하는 `compatible`, 한 개의 정수 셀 `book,limit-mrad`, `status` 속성을 작성한다. 동작 범위는 800 mrad, 상태는 `okay`로 둔다. 빌드 스크립트가 커널 소스에 교육용 드라이버와 해당 빌드 규칙을 추가하므로 다른 개발에 사용하는 소스 트리는 그대로 둔다.

```bash
export KERNEL_SRC="$HOME/src/linux-6.12"
export OUT="$PWD/linux/out"
bash linux/build.sh kernel
bash linux/build.sh root
bash linux/build.sh dtb
python3 linux/smoke.py
```

| 파일 | 실행할 때의 역할 | 언제 다시 만드는가 |
| --- | --- | --- |
| kernel/arch/arm64/boot/Image | CPU와 메모리 초기화, 드라이버 실행 | 내장 드라이버나 커널 설정 변경 |
| book.dtb | 장치 목록과 제품 속성 전달 | 관절 범위나 장치 연결 변경 |
| root.cpio | 초기 파일시스템과 첫 프로그램 제공 | 사용자 프로그램 변경 |

먼저 `Image`를 커널로 직접 지정하면 부트로더의 환경 변수와 파일 배치를 따로 다루지 않고 커널을 관찰할 수 있다. 이 경로로 명령 처리를 확인한 후 `bash linux/uboot.sh`를 실행한다. 실습서 6절을 참고해 이번 빌드에서 출력한 주소와 길이로 `booti`를 실행한다. 커널 진입 이후 두 경로에서 같은 드라이버가 등록되는지 비교한다. 실제 SoC의 초기 펌웨어와 전원 초기화는 06단원의 부트 체인에서 따로 다룬다.

## 장치 트리 속성이 제어 명령으로 바뀌는 과정

`linux/limit.dtso`에 지정한 관절 범위는 정수 800이다. 커널은 `compatible` 속성으로 드라이버를 연결한다. `linux/book_limit.c`의 probe 함수가 그 값을 읽어 장치별 속성을 등록한다. `linux/init.c`의 첫 프로세스는 sysfs를 마운트하고 `limit_mrad`를 읽는다.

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