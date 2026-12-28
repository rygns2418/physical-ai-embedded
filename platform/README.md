# 임베디드 로봇 시스템 종합설계

입력한 평면 좌표를 따라 움직이는 가상 2축 로봇 팔을 설계한다. 처음에는 관절 하나의 위치를 계산한다. 같은 코드를 펌웨어, RTOS와 리눅스에 연결해 로봇을 제어하고, 제어기의 동작을 학습한 모델을 ARM64에서 실행한다.

[18개 단원 실습 설계표](COURSE.md) · [실물 MCU 없이 실행할 때](virtual.md)

## 개발 순서

모든 명령은 이 파일이 있는 `platform` 디렉터리에서 실행한다. [준비물](MATERIALS.md)에서 개발 환경을 선택한다.

| 범위 | 실습서 | 다음 단계에 사용할 내용 |
| --- | --- | --- |
| 01–03 | [Cortex-M 펌웨어 설계](design/firmware.md) | 입출력에서 분리한 관절 제어 모듈 |
| 04–05 | [Zephyr RTOS 포팅과 주변장치 제어](design/zephyr.md) | 직접 정의한 axis_f103 보드와 Zephyr ELF |
| 06–09 | [ARM64 임베디드 리눅스 구축](design/linux-system.md) | Image, DTB와 initramfs |
| 10–12 | [실시간 통신과 위치 제어](design/feedback.md) | 목표와 관측으로 명령을 만드는 위치 제어기 |
| 13–15 | [로봇 기구학과 궤적 제어](design/motion.md) | 2축 로봇 팔 모형, 궤적, ROS 2 관측기 |
| 16–18 | [로봇 모방 학습과 엣지 추론](design/edge-ai.md) | 정책 가중치와 추론용 초기 파일시스템 |

[시스템 통합 실습](design/integration.md)에서 각 단계의 결과를 조합한다. 별도의 [단일 관절 실습](axis.md)은 통신과 동작을 더 단순한 환경에서 관찰할 때 참고한다.

## PC에서 먼저 실행하기

Python 3.10 이상의 표준 라이브러리로 실행할 수 있다. Windows에서는 환경에 맞게 `python3`를 `python` 또는 `py -3`로 바꾼다.

```bash
python3 -m arm.demo
python3 -m arm.learn
python3 -m arm.demo --mode int8
python3 -m arm.demo --point 240,100 --point 260,60 --steps 36 --name custom
```

출력은 `arm/out`에 저장한다. `samples/arm-qemu-control.csv`와 `samples/arm-qemu-edge.csv`는 실제 QEMU 실행에서 얻은 두 가지 경로다. 웹 교과서의 재생 화면은 이 파일을 읽는다. 위치는 실제 모터 대신 MCU 메모리에서 갱신되는 가상 관절의 값이다.

## 전체 시스템에서 실행하기

[1단계](design/firmware.md)에서 NUCLEO-F103RB로 시작한다. [2단계](design/zephyr.md)에서 같은 보드에 axis_f103용 Zephyr를 올리고 [3단계](design/linux-system.md)에서 ARM64용 펌웨어와 커널을 만든다. 4·5단계 제어기와 기구학을 구현한 뒤 같은 보드에서 얻은 기록을 학습에 사용한다. 아래 직렬 포트 예시는 PC에서 찾은 장치명으로 맞춘다.

```bash
export PORT=/dev/ttyACM0
python3 -m arm.single --chain --serial "$PORT" --open-loop
python3 -m arm.demo --chain --serial "$PORT" --mode control
python3 -m arm.dataset --chain --serial "$PORT"
python3 -m arm.learn --episodes arm/out/nucleo-episodes.csv
bash arm/build.sh
python3 -m arm.demo --chain --serial "$PORT" --mode edge
python3 -m arm.inspect arm/out/nucleo-edge.csv --compare arm/out/nucleo-control.csv --sample 48
```

[웹 교과서에서 보기](https://rygns2418.github.io/physical-ai-embedded/#projects)