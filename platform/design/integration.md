# 2축 로봇 팔의 좌표 제어와 모방 학습

## 한 시스템으로 조립하는 순서

목표는 작업자가 지정한 평면 좌표들을 순서대로 방문하는 로봇 팔을 구현하는 것이다. 서로 다른 관절 각도를 직접 입력할 필요 없이 작업 좌표 목록만 바꾸면 된다. 기본 작업점은 A(260, 60), B(210, 180), C(190, 70)이며 단위는 mm다.

| 구분 | 지금까지 만든 것 | 통합할 때의 역할 |
| --- | --- | --- |
| [01 펌웨어](firmware.md) | control.c, control.h | 관절의 위치와 상태를 갱신한다 |
| [02 실시간 운영체제](zephyr.md) | axis_m3 보드와 zephyr.elf | 하나의 펌웨어를 어깨와 팔꿈치에 각각 실행한다 |
| [03 임베디드 리눅스](linux-system.md) | Image, book.dtb, root.cpio | 장치의 동작 범위를 읽고 명령을 변환한다 |
| [04 위치 제어](feedback.md) | feedback 함수 | 직전 관측으로 다음 명령을 계산한다 |
| [05 로봇공학](motion.md) | 경로 생성기, 기구학, URDF | 작업 경로를 만들고 실제 모형 좌표를 구한다 |
| [06 로봇 학습](edge-ai.md) | weights.h, robot.cpio | 학습으로 얻은 정책을 ARM64에서 실행한다 |

기준 제어 경로에서는 PC가 두 관절 명령을 계산한다. 학습 모델 경로에서는 PC가 계획한 좌표와 지난 상태를 ARM64로 보내고 응답으로 받은 명령을 쓴다. 두 경로 모두 동일한 리눅스의 제한 처리와 두 개의 MCU를 거친다. PC에 있는 `arm/board.py`가 가상 직렬 포트를 서로 이어 주고 응답을 묶는다.

## PC로 전체 동작 먼저 살펴보기

실습 ZIP의 `platform`에서 Python 3.10 이상을 사용한다. 학습과 모형 계산에는 별도 패키지가 필요 없다. Windows에서 실행할 때는 `python3` 대신 자신의 Python 실행 명령을 사용한다.

```bash
python3 -m arm.demo --mode control
python3 -m arm.learn
python3 -m arm.demo --mode learned
python3 -m arm.demo --mode int8
```

`arm/out`에는 학습 자료와 세 경로의 CSV가 남는다. `pc-control.csv`는 역기구학과 위치 피드백, `pc-learned.csv`는 실수 가중치, `pc-int8.csv`는 8비트로 저장한 가중치를 사용한다. 각 파일에서 마지막 열은 계획한 위치와 순기구학으로 계산한 위치 사이의 직선거리다.

## 세 가상 보드에서 같은 경로 실행

1~3단계에서 커널과 펌웨어를 빌드한 Ubuntu 또는 WSL2 환경에서 이어 간다. `arm.learn`을 해당 환경에서도 한 번 실행한다. 아래에서 기본 리눅스 이미지와 정책이 포함된 이미지로 각각 108쌍의 관절 명령을 보낸다.

```bash
python3 -m arm.demo --qemu --mode control
python3 -m arm.learn
bash arm/build.sh
python3 -m arm.demo --qemu --mode edge
```

슬라이더의 1번째 응답은 CSV의 `step=0`이다. A, B, C에 도착한 뒤 잠시 멈추는 구간 끝은 각각 36번째, 72번째, 108번째다. 실행 기록에서는 다음 값을 얻었다.

| QEMU 실행 | A 도착 오차 | B 도착 오차 | C 도착 오차 | 이동 중 최대 오차 |
| --- | --- | --- | --- | --- |
| 기준 제어기 | 0.080 mm | 0.135 mm | 0.067 mm | 16.433 mm |
| ARM64 학습 모델 | 0.363 mm | 0.676 mm | 0.520 mm | 16.310 mm |

위 기록은 링크 길이가 고정된 가상 관절 모형의 결과다. `ARM64_matches 108`은 같은 입력으로 PC와 ARM64가 계산한 정수 명령 쌍이 일치한 횟수다. 두 제어 방식이 같은 궤적을 만들었다는 뜻과는 다르다.

## 한 구간을 읽고 설계 바꾸기

36번째 응답에서 기준 제어기의 두 관절은 (−280, −20) mrad다. 학습한 제어기의 관절은 (−280, −17) mrad다. 링크 길이가 140 mm인 팔꿈치 쪽에서 0.003 rad 차이가 나면 끝점 사이의 거리는 작은 각도 근사로 약 0.42 mm다. 기준점 A에 대한 오차와 두 제어기 사이의 거리는 기준이 다르다. 아래 코드로 두 종류의 차이를 직접 계산해 보자.

```bash
python3 - <<'PY'
from math import dist
import csv
def tips(mode):
    with open("samples/arm-qemu-"+mode+".csv") as f:
        return [(float(r["x_mm"]), float(r["y_mm"])) for r in csv.DictReader(f)]
a, b = tips("control"), tips("edge")
for i, target in zip((35, 71, 107), ((260,60), (210,180), (190,70))):
    print(i+1, round(dist(a[i],target),3), round(dist(b[i],target),3), round(dist(a[i],b[i]),3))
PY
```

실습 소스에 기본 실행의 두 파일을 포함했다. 직접 만든 기록을 비교할 때는 파일명을 `arm/out/qemu-control.csv`와 `arm/out/qemu-edge.csv`로 바꾼다. ROS 2를 사용한다면 [관측기 실행 절차](motion.md)에 따라 관측기를 먼저 열고 제어 명령에 `--ros`를 붙인다.

## 자신의 용도에 맞게 다시 설계하기

첫 변경은 목표와 이동 시간을 바꾸는 것이다. 아래 예에서는 두 지점을 이동하며 각 구간에 36회의 이동 명령을 할당한다. 각 수치에는 mm 단위를 쓴다. 같은 옵션을 두 모델에 적용한다. 같은 이름은 기존 출력 파일을 덮어쓰므로 작업마다 이름을 지정한다.

```bash
python3 -m arm.demo --point 240,100 --point 260,60 --steps 36 --name my-path
python3 -m arm.demo --point 240,100 --point 260,60 --steps 36 --mode int8 --name my-model
```

그다음은 목적에 맞게 설계의 한 부분을 변경한다. 아래 사례에서 원하는 용도를 고르거나 직접 정한다.

- **다점 측정 장치**에서는 위치 오차가 1 mm 밑으로 3회 연속 들어올 때 측정 신호를 남긴다. 정지 시간을 일정하게 정한 기존 방식과 총 작업 시간을 비교한다.
- **평면 드로잉 장치**에서는 선분 중간의 경로 이탈을 줄인다. 기준점을 지나는 시각이 늦는 현상과 선분에서 수직으로 벗어나는 현상을 구분해 속도 계획을 조절한다.
- **작업 공간이 다른 로봇 팔**에서는 링크 길이를 변경한다. `geometry.py`와 `arm.urdf`에서 공구 장착 위치와 링크 길이를 함께 바꾸고 새 작업 영역에서 시연을 다시 모은다. 기존 모델의 입력 분포가 어떻게 달라졌는지 확인한다.

완성한 시스템은 원하는 작업 좌표를 입력받고, 제어 방식에 따라 명령을 생성하며, 실제 모형이 그린 경로를 다시 보여 줄 수 있어야 한다. 이 구조를 유지하면 경로 계획기와 제어 모델을 각각 다른 방식으로 교체할 수 있다.