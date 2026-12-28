# 임베디드 로봇 시스템 종합설계

입력한 평면 좌표를 따라 움직이는 가상 2축 로봇 팔을 설계한다. 처음에는 관절 하나의 위치를 계산한다. 같은 코드를 펌웨어, RTOS와 리눅스에 연결해 로봇을 제어하고, 제어기의 동작을 학습한 모델을 ARM64에서 실행한다.

[18개 단원 실습 순서표](COURSE.md) · [실물 MCU 없이 실행할 때](virtual.md)

## 개발 순서

모든 명령은 이 파일이 있는 `platform` 디렉터리에서 실행한다. [준비물](MATERIALS.md)에서 개발 환경을 선택한다.

| 범위 | 종합설계 단계별 안내 | 다음 단계에 사용할 내용 |
| --- | --- | --- |
| 01–03 | [Cortex-M 펌웨어 설계](design/firmware.md) | 입출력에서 분리한 관절 제어 모듈 |
| 04–05 | [Zephyr RTOS 포팅과 주변장치 제어](design/zephyr.md) | 직접 정의한 axis_f103 보드와 Zephyr ELF |
| 06–09 | [ARM64 임베디드 리눅스 구축](design/linux-system.md) | Image, DTB와 initramfs |
| 10–12 | [실시간 통신과 위치 제어](design/feedback.md) | 목표와 관측으로 명령을 만드는 위치 제어기 |
| 13–15 | [로봇 기구학과 궤적 제어](design/motion.md) | 2축 로봇 팔 모형, 궤적, ROS 2 관측기 |
| 16–18 | [로봇 모방 학습과 엣지 추론](design/edge-ai.md) | 정책 가중치와 추론용 초기 파일시스템 |

[최종 결과 비교](design/integration.md)에서 각 단계의 결과를 조합한다. 별도의 [단일 관절 응용 예제](axis.md)은 통신과 동작을 더 단순한 환경에서 관찰할 때 참고한다.

## 단원 실습 결과 해설

각 단원의 실습을 마치고 해당 부분의 코드와 실행 결과를 대조한다. 해설의 명령은 `platform` 폴더에서 실행한다. 시작 코드 ZIP을 사용할 때는 해당 단원의 TODO를 먼저 완성한다. 단원별로 해설에서 지정한 도구와 빌드 결과가 필요하다.

| 단원 | 코드와 실험 |
| --- | --- |
| 01 | [명령이 끝나는 시각과 멈추는 위치](study/01.md) |
| 02 | [C의 인수 세 개를 레지스터에서 추적하기](study/02.md) |
| 03 | [초기값 20은 어디에서 RAM으로 옮겨질까](study/03.md) |
| 04 | [같은 직렬 포트인데 클록을 바꾸면 왜 글자가 깨질까](study/04.md) |
| 05 | [보드 정의가 드라이버 호출로 이어지는 경로](study/05.md) |
| 06 | [플래시의 바이트가 실행 주소로 옮겨지는 과정](study/06.md) |
| 07 | [커널이 부팅된 뒤 누가 첫 명령을 받는가](study/07.md) |
| 08 | [같은 커널에 다른 장치 설정을 전달하기](study/08.md) |
| 09 | [같은 입력이 다른 명령으로 바뀌는 지점](study/09.md) |
| 10 | [1 ms, 40 ms, 왕복 시간은 각각 어느 시계로 재는가](study/10.md) |
| 11 | [요청, 허용된 목표, 관측값을 순번으로 연결하기](study/11.md) |
| 12 | [같은 위치를 목표로 할 때 이득과 응답 지연의 영향](study/12.md) |
| 13 | [링크 길이로 닿는 점과 관절이 갈 수 있는 점](study/13.md) |
| 14 | [두 관절의 이름, 단위와 시각을 맞춰 한 자세로 만들기](study/14.md) |
| 15 | [계산 간격을 줄이면 추종 오차가 커지는 경우](study/15.md) |
| 16 | [시연 한 행에 담을 관측과 정답을 정하기](study/16.md) |
| 17 | [가중치를 8비트로 저장해도 계산이 실수인 이유](study/17.md) |
| 18 | [같은 로봇 팔을 정지 촬영과 연속 검사에 쓰려면](study/18.md) |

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