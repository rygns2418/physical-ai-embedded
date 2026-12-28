# 실습 준비물과 환경 선택

가장 먼저 정할 것은 확인하려는 동작이다. 센서 값을 해석하고 제어 알고리즘을 검증하는 데에는 웹 브라우저가 있으면 된다. 컴파일한 펌웨어와 리눅스 커널을 함께 부팅하려면 PC에 개발 환경을 만든다. 실물 보드는 물리적인 USB 연결과 기판에서의 동작을 확인할 단계에 선택한다.

## 종합설계 준비 순서

[설계 1단계](design/firmware.md)는 PC의 C 컴파일러와 Arm 베어메탈 도구, QEMU만 있으면 된다. [2단계](design/zephyr.md)에서는 Zephyr의 보드 지원 파일을 직접 만들고, [3단계](design/linux-system.md)에서는 별도의 ARM64 리눅스 도구를 준비한다. 2축 로봇 팔 전체를 실행할 때는 한 PC에 리눅스 가상 보드 하나와 같은 Zephyr 이미지를 사용하는 MCU 가상 보드 두 개를 띄운다. 실물 보드를 여러 장 구입할 필요가 없다.

[4단계](design/feedback.md)부터 [5단계](design/motion.md)와 [6단계](design/edge-ai.md)의 PC 모형과 정책 학습은 Python 3.10 이상에서 표준 라이브러리만으로 실행할 수 있다. [시스템 통합](design/integration.md)의 QEMU 경로는 앞의 빌드 결과가 필요하다. ROS 2 Jazzy는 관절 토픽을 주고받을 때 선택한다.

## 보드 구매 없이 시작하기

| 목표 | 준비할 환경 | 완료를 확인할 증거 |
| --- | --- | --- |
| 본문·기본 실습·설계 과제 | JavaScript와 WebAssembly를 허용한 최신 브라우저 | 예제 출력과 직접 작성한 함수의 시험 결과 |
| 시연 수집과 정책 학습 | PC와 Python 3.10 이상 | 학습 계수, 검증 오차, 통신 중단 시 위치 기록 |
| 펌웨어와 리눅스 통합 | Ubuntu 24.04 x86-64 또는 WSL2의 같은 배포판 | 두 가상 보드의 부팅 메시지, 명령·응답과 만료 기록 |
| ROS 2 토픽과 기록 재생 | 선택 사항인 Ubuntu 24.04 호스트의 ROS 2 Jazzy | 관절 상태와 명령 토픽, MCAP 기록 |

웹 편집기는 교재에 포함된 입력을 사용한다. 브라우저에서 결과가 맞으면 입력과 계산 규칙을 확인한 것이다. 실제 커널 빌드와 장치 입출력은 내려받은 실습 자료에서 진행한다. 기존 PC가 있다면 가상 실습에 별도 MCU 보드, 리눅스 보드, GPU나 카메라가 필요하지 않다.

## 가상 보드의 개발 환경

호스트는 실습 프로그램을 실행하는 PC다. Cortex-M3에서 Zephyr를, Cortex-A57에서 ARM64 리눅스를 실행한다. 단일 관절 실습에서는 MCU 하나와 리눅스 하나를 연결한다. 호스트 Python이 두 가상 직렬 포트 사이에서 메시지를 전달한다. 실물 PC 두 대나 두 종류의 ARM 프로세서를 구매할 필요가 없다.

도구와 소스의 첫 설치에는 인터넷과 쓰기 가능한 작업 공간이 필요하다. WSL2에서는 Ubuntu 홈 디렉터리 아래에 공백 없는 경로를 만든다. 커널은 실습 전용 소스 사본을 준비한다. 빌드 과정에서 드라이버 파일과 Makefile이 바뀐다. 아래 명령으로 도구와 여유 공간을 확인한다.

```sh
python3 --version
df -h "$HOME"
qemu-system-arm --version
qemu-system-aarch64 --version
aarch64-linux-gnu-gcc -dumpmachine
dtc --version
```

- [MCU 준비](mcu/README.md)에서 west, Zephyr 4.2.0과 SDK 0.17.2의 Arm 도구를 준비한다. 전용 가상 환경을 활성화한 뒤 `west --version`을 확인한다.
- [리눅스 준비](linux/README.md)에서 Linux 6.12 소스, AArch64 교차 컴파일러, 정적 C 라이브러리와 장치 트리 도구를 준비한다. MCU용 컴파일러와 리눅스용 컴파일러의 실행 대상이 다르다.
- 한 축으로 동작을 비교하는 보충 과정은 [단일 관절 실습](axis.md)을 따른다. [정책 실습](policy/README.md)에서 먼저 `python3 -m policy.train`을 실행한다. 두 가상 보드의 개별 시험을 마치면 같은 `platform` 폴더에서 `python3 run.py`로 연결한다. 반복할 때는 기존 결과 파일을 보존할 경로를 정한다.

## 실물 MCU를 사용할 때의 부품 목록

| 준비물 | 수량 | 구입 전에 확인할 점 |
| --- | --- | --- |
| ST NUCLEO-F103RB | 1장 | MB1136 기판과 내장 ST-LINK/V2-1, USB Mini-B 단자 |
| USB 데이터 케이블 | 1개 | 기판 쪽 Mini-B, PC 쪽 USB-A 또는 USB-C |
| USB 변환 어댑터 | 필요할 때 1개 | 케이블과 PC 단자가 다를 때 데이터 전송 지원 여부 |

Mini-B와 Micro-B는 모양이 다르다. 충전 전용 케이블은 전원 표시등이 켜져도 PC에서 인식되지 않을 수 있다. 보드의 내장 디버거와 가상 COM 포트(VCP)를 이용하므로 별도 디버거와 USB-UART 변환기는 필요 없다. 판매처마다 케이블 포함 여부와 배송비가 다르므로 구성품을 확인한다. 매 실험마다 소모하는 부품은 없다.

[ST 제품 정보](https://www.st.com/en/evaluation-tools/nucleo-f103rb.html), [보드별 USB 단자 표](https://www.st.com/resource/en/data_brief/nucleo-f103rb.pdf#page=5), [UM1724 기판 설명서](https://www.st.com/resource/en/user_manual/um1724-stm32-nucleo64-boards-mb1136-stmicroelectronics.pdf)를 대조한다. 다른 NUCLEO 모델은 보드 이름, UART 번호, 핀과 메모리가 다를 수 있다. 기존 오버레이와 바이너리를 그대로 쓰지 않고 대상 보드 정의에 맞춰 다시 빌드한다.

## USB 연결과 접근 권한 점검

외부 장치를 분리한 실습 보드 한 장을 ST-LINK 쪽 USB에 연결한다. WSL2에서는 Windows에 보이는 USB 장치를 [Microsoft의 USB 연결 절차](https://learn.microsoft.com/en-us/windows/wsl/connect-usb)에 따라 Ubuntu로 전달한다. 다음 명령은 Linux에서 실행한다. `lsusb`가 없다면 `usbutils` 패키지를 확인한다.

```sh
lsusb
ls -l /dev/serial/by-id/
id -nG
ls -l /dev/ttyACM0
```

- 연결 전후 목록을 비교해 ST-LINK와 포트를 식별한다. `/dev/ttyACM0`은 예시다. 장치 소유 그룹이 `dialout`이면 해당 그룹과 현재 계정의 소속을 대조한다. 권한이 필요하면 관리자에게 요청하고 그룹 변경 후 다시 로그인한다.
- 펌웨어를 기록하는 OpenOCD의 USB 접근 권한과 직렬 포트 권한은 따로 확인한다. 플래시는 기존 펌웨어를 대체하므로 필요한 원본을 먼저 확보한다.
- MCU 안내서대로 기록한 뒤 직렬 모니터를 닫고 `platform`에서 `python3 mcu/tests/probe.py --serial /dev/ttyACM0`을 실행한다. 안내가 나오면 RESET을 한 번 눌러 `READY MCU`와 `probe OK`를 확인한다.
- 통합 시험에서 실물 MCU를 선택하면 ARM64 가상 보드는 계속 사용한다. 호스트 Python에서 `import serial`이 가능한지 확인하고 필요하면 가상 환경에 pySerial을 설치한 뒤 `python3 run.py --serial /dev/ttyACM0`을 실행한다.

## 단원별 추가 도구와 실습 범위

- 01~08단원은 실습별로 C 컴파일러, Arm 분석 도구, QEMU, U-Boot와 장치 트리 도구를 사용한다. 04단원 버튼·LED 동작 확인은 실물 기판이 필요하며 빌드와 최종 설정 확인은 PC로 가능하다.
- 09~11단원에서 커널 모듈을 적재하거나 부하를 주고 가상 CAN을 구성할 때는 해당 단원의 전용 Ubuntu 가상 머신을 사용한다. 통합 실습의 최소 ARM64 게스트와 필요한 커널 기능이 다르다.
- 12~18단원은 과제에 따라 OpenCV, MuJoCo, PyTorch CPU판, ONNX Runtime 등을 별도 가상 환경에 준비한다. 단원별 README의 버전을 확인하고 필요한 것부터 설치한다.
- [ROS 2 Jazzy](https://docs.ros.org/en/jazzy/Installation/Ubuntu-Install-Debs.html)는 호스트에 설치한다. `source /opt/ros/jazzy/setup.bash` 후 `ros2 topic list`로 환경을 점검한다. 14단원의 기록 실습과 통합 정책의 ROS 경로에는 rosbag2와 해당 저장 플러그인이 필요하다.

실물 기판에서도 관절은 메모리의 위치 변수로 표현한다. 모터 전원, 구동 회로와 배선은 이 실습의 범위 밖이다. 보드에서 통신 중단에 따른 위치 유지가 확인돼도 기계의 제동 성능을 입증한 것은 아니다.
