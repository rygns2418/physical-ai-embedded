# 실습 준비물과 부품 목록

## 무엇을 준비해야 하나

**기본 구성은 개발 PC 한 대, NUCLEO-F103RB 한 장과 USB 데이터 케이블 한 개**다. 01·02단원은 PC만으로 시작한다. 03단원에 기판을 연결해 05단원까지 같은 MCU로 진행한다. 06단원부터는 PC에 가상 ARM64 AP를 추가한다. 10단원부터 두 대상을 연결해 18단원까지 쓴다. [전체 실습 순서표](COURSE.md)에서 코드와 결과물의 순서를 확인할 수 있다.

관절이 움직이는 방식은 MCU 메모리에서 계산하고 로봇 팔 모형으로 관찰한다. 제어기 내부에서 타이머와 UART를 직접 다루지만 외부 모터, 별도 전원, 엔코더, GPU와 리눅스 기판은 단원 실습 준비물에 포함되지 않는다.

## 기판과 케이블 규격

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
- AP와 연결할 때는 05단원에서 설치한 가상 환경을 활성화한다. `python3 -c 'import serial'`이 성공하면 11단원의 `python3 -m arm.single --chain --serial "$PORT" --open-loop`를 실행할 준비가 된 것이다.

## 단원별 개발 환경

| 단원 | 필요한 프로그램 | 준비 방법 |
| --- | --- | --- |
| 01–03 | Ubuntu 24.04, Python 3, GCC, Arm GNU 도구, OpenOCD | [1단계 안내](design/firmware.md)에서 호스트와 STM32 프로그램을 구분해 빌드한다. |
| 04–05 | pySerial, west, Zephyr 4.2.0과 Arm 도구 | [Zephyr 설치와 실행](mcu/README.md)에 프로젝트 환경을 처음 만드는 절차가 있다. |
| 06–09 | QEMU ARM64 virt, TF-A 2.12.0, U-Boot, Linux 6.12, AArch64 GNU 도구, dtc | [3단계 안내](design/linux-system.md)에 패키지, 소스와 빌드 명령이 있다. |
| 10–13 | 같은 직렬 포트와 두 빌드 결과, Python 3.10 이상 | [통신·제어](design/feedback.md)에서 1축으로 시작해 [기구학](design/motion.md)에서 2축으로 확장한다. |
| 14 | 호스트의 ROS 2 Jazzy, sensor_msgs, rosbag2와 MCAP | [Ubuntu용 ROS 2 설치](https://docs.ros.org/en/jazzy/Installation/Ubuntu-Install-Debs.html)를 따른다. ROS 2가 없는 환경에서는 기존 CSV로 좌표 변환을 살펴본다. |
| 15–18 | Python 표준 라이브러리, pySerial, 기존 커널 빌드와 크로스 컴파일러 | [모방 학습과 엣지 추론](design/edge-ai.md)에서 관절 제어 기록을 다시 사용한다. |

WSL2에서도 크로스 빌드와 QEMU 실습을 할 수 있다. 커널과 Zephyr 소스는 Linux 홈의 공백이 없는 전용 경로를 권장한다. 직접 작성할 때는 시작 코드 ZIP의 `student/platform`을, 구현된 전체 코드를 먼저 실행하려면 완성 코드 ZIP의 `platform`을 사용한다. 처음부터 끝까지 같은 폴더를 쓰고 다른 버전을 위에 덮어쓰지 않는다.

## 기판이 없을 때

[가상 MCU 대체 경로](virtual.md)는 QEMU LM3S6965EVB를 쓴다. 이 경우에도 ARM64 AP, 관절 제어기, 기구학, 데이터 수집과 학습 모델은 그대로 이어진다. 실물 기판용 바이너리를 가상 MCU에 넣거나 가상용을 기판에 올리지 않는다.

개발 도구를 설치하기 전이라면 웹 브라우저의 144개 코드 예제, 18개 연습문제와 [최종 결과 비교](design/integration.md)의 경로 편집기를 이용할 수 있다. 최초 실행에는 Pyodide와 Python 런타임을 받을 인터넷 연결이 필요하다. 응용 예제에서만 사용하는 OpenCV, MuJoCo, PyTorch, ONNX Runtime 등은 해당 예제에 적힌 환경에서 별도로 준비한다.

## 확장 장비를 선택할 때

- 실측 주기와 신호 파형이 필요한 경우 로직 분석기를 추가할 수 있다. VCP 왕복 시간과 선로에서 본 시간을 분리한다.
- CAN 통신은 제어기와 트랜시버, 두 번째 참여 장치와 종단 구성을 함께 결정한 뒤 선택한다. 단원 실습에서는 VCP를 사용한다. STM32F103의 내장 CAN 기능은 클래식 CAN이다.
- 로봇 팔의 관절을 물리 장치로 바꿀 때는 모터와 드라이버, 위치 센서, 전원과 기구를 구동 조건에 맞춰 별도 설계해야 한다. 교재의 mrad 위치 모형은 모터 전력단을 구동하는 프로그램이 아니다.
