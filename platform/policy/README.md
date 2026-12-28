# 한 관절에서 시연을 수집하고 같은 정책으로 ROS 2까지 연결하기

목표가 600 mrad이고 현재 위치가 0이면 첫 명령은 450 mrad다. 그런데 40 ms 뒤 위치는 최대 160 mrad다. 이 차이를 이해하려면 정책이 요구한 위치, 하위 계층이 받아들인 위치, 실제로 관측한 위치를 따로 기록해야 한다. 이 실습은 세 값을 구분하며 데이터 수집부터 통신 중단까지 검증한다. 모든 장치는 가상 장치다.

모든 명령은 교재의 `platform/`에서 실행한다. 1~3절은 Python 3.10 이상 표준 라이브러리만 쓴다. 4절부터는 Ubuntu 24.04의 ROS 2 Jazzy와 DDS, rclpy, sensor_msgs, trajectory_msgs, rosbag2 및 MCAP 저장 플러그인이 필요하다. QEMU 빌드가 없어도 Python 모형으로 ROS 2 경로를 연습할 수 있다.

## 1. 같은 시간축에 관측과 행동을 놓는다

첫 명령부터 현재 폴더에 같은 이름의 결과 파일을 다시 쓴다. 다른 실험을 보존하려면 학습 명령에 `--out trial_2`를 붙인다.

```bash
python3 -m policy.train
python3 -m unittest -v policy.test_policy
```

| 파일 | 어떤 결정을 검토하는가 |
| --- | --- |
| `demos.csv` | 에피소드별 시각과 위치, 시연자의 명령과 다음 관측이 올바르게 짝지어졌는지 확인한다. |
| `policy.json` | 모델 종류, 단위, 정책 주기와 학습된 계수를 저장한다. 호스트와 ROS 노드가 같은 파일을 읽는다. |
| `evaluation.csv` | 같은 시험 목표에서 정책별로 관절을 새로 초기화하고 각 주기 끝의 오차를 기록한다. |

시연자는 매 40 ms마다 현재 오차의 3/4만큼 목표에 가까워지는 **절대 위치**를 지시한다. `plant.py`의 가상 관절은 1 ms마다 최대 4 mrad씩 움직인다. 두 목표를 차례로 추종한 기록을 한 에피소드로 묶는다. 목표를 바꿀 때 위치를 유지하고 새 에피소드를 시작할 때만 0으로 초기화한다. 첫 에피소드의 시작 부분은 다음과 같다.

```text
episode,time_ms,goal_mrad,pos_mrad,command_mrad,next_mrad
0,0,240,0,180,160
0,40,240,160,220,220
0,80,240,220,235,235
```

첫 행에서 180은 시연자가 요청한 행동이고 160은 하위 속도 제한을 거친 결과다. 두 번째 행의 현재 위치가 그 160에 이어진다. 같은 에피소드의 마지막 행과 다음 에피소드의 첫 행은 연결하지 않는다.

## 2. 행동 복제를 손으로 검산한다

관측 오차를 e = 목표 − 위치, 시연 동작을 a = 명령 − 위치로 놓는다. 예측한 변화량은 k·e다. 모든 시연의 제곱오차 합 Σ(a − ke)²을 k로 미분하면 −2Σ(ea) + 2kΣ(e²)가 된다. 따라서 최솟값을 만드는 계수는 Σ(ea) / Σ(e²)다. 오차가 항상 0인 기록으로는 분모도 0이어서 이득을 알 수 없다. 첫 행 하나로 계산하면 240 × 180 / 240² = 0.75다. 실제 학습은 160행을 모두 쓰고 정수 반올림 때문에 약간 다른 값이 나온다.

```python
from policy.model import load, predict
model = load("policy.json")
print(predict(model, 600, 0))     # 450
print(predict(model, -600, 0))    # -450
```

실행 시 `predict`는 변화량에 현재 위치를 더한 뒤 반올림하고 ±800 mrad 범위로 제한한다. 단위와 40 ms 주기를 저장해 잘못된 모델을 일찍 발견한다. 상위 목표 범위는 ±600 mrad다. 정책의 제한, Linux 계층의 검사, MCU 자체의 한계는 서로 다른 위치에서 적용된다.

## 3. 시연을 모방하는 능력과 목표 추종을 따로 평가한다

학습에는 절댓값 240, 320, 400, 520 mrad의 목표를 사용한다. 독립 시험은 절댓값 180, 450, 600 mrad를 사용한다. 각 정책은 자신이 만든 다음 위치를 다시 입력으로 받는다. 40 ms 주기 끝에서 측정한 절대 오차의 평균이 MAE이고, `within_5`는 오차가 5 mrad 이하인 표본의 수다. 한 에피소드 안의 표본에는 상관관계가 있으므로 이를 160번의 독립 작업 성공률로 해석하지 않는다.

```text
train_rows=160 sum_ea=4331270 sum_e2=5774876
gain=0.750020 first_command=450 mrad
baseline MAE=113.362 mrad within_5=32/160
learned  MAE=73.287 mrad within_5=120/160
direct   MAE=71.375 mrad within_5=132/160
t=149 ms pos=596 mrad mode=ACTIVE
t=150 ms pos=596 mrad mode=HOLD
t=200 ms pos=596 mrad mode=HOLD
```

이득 0.25의 기준 정책보다 학습한 정책이 빠르게 따라간다. 목표를 바로 보내는 `direct`가 이 실험에서는 오차가 가장 작다. 모형에 관성이나 오버슈트가 없고 평가가 명령 변화량에 비용을 부과하지 않기 때문이다. 이 결과로 복잡한 정책이 더 낫다고 결론 내릴 수 없다.

마지막 세 줄은 독립된 중단 시험이다. 처음에 800 mrad 명령을 한 번 보낸다. MCU의 `joint_advance`와 같은 규칙으로 149번째 틱까지 이동해 149 × 4 = 596 mrad에 도달한다. 150번째 틱은 새 이동보다 HOLD를 우선한다. 이 상태의 목표는 현재 위치다. 0으로 복귀하라는 지시와 구분한다.

**반증 과제.** `fit`에서 `command_mrad` 대신 `next_mrad`를 사용해 별도 폴더에 다시 학습한다. 첫 행으로 추정한 계수는 160/240이 된다. 전체 이득과 각 목표 전환 직후 5표본의 MAE를 비교한다. 하위 속도 제한을 시연자의 의도로 오해했을 때 생긴 차이를 설명하고 원본으로 되돌린다.

## 4. ROS 2 브리지로 하위 장치를 교체한다

정책 노드는 하위 장치가 Python인지 QEMU인지 모른다. 관절 이름은 `virtual_joint`이며 두 노드는 다음 네 토픽으로 관측·명령과 판정 근거를 남긴다.

| 토픽 | 메시지 | 기록할 값 |
| --- | --- | --- |
| `/lab/goal_mrad` | std_msgs/msg/Int32 | 정책이 사용한 최종 목표(mrad) |
| `/joint_commands` | trajectory_msgs/msg/JointTrajectory | 한 점의 절대 위치(rad), 발행 시각 |
| `/joint_states` | sensor_msgs/msg/JointState | 관절 위치(rad), 호스트에서 상태 행을 읽은 시각 |
| `/lab/status` | std_msgs/msg/String | 응답 원문과 MCU 틱(ms), 오류 사유 |

브리지는 한 점을 즉시 적용할 목표로 해석한다. 예를 들어 0.450 rad는 파이프에 `450` 한 줄로 들어간다. 하위 응답은 `S 순번 적용목표 현재위치 틱 상태` 형식이다. `S 2 450 0 1234 OK`라면 명령은 수용됐고 관측 위치는 아직 0이다. 이때 `/joint_states`에는 0.0 rad를 발행한다. `E`로 시작하는 오류는 상태 원문으로만 남긴다. 이 브리지는 rclpy와 표준 입출력을 사용하는 교육용 어댑터이며 ros2_control 하드웨어 플러그인 구현은 별도 과제다.

세 터미널에서 같은 `platform/` 폴더를 연다. 스크립트가 Jazzy 환경을 읽고 호스트 내부 탐색과 실습용 도메인 73을 설정한다. 같은 PC에 다른 ROS 시스템이 있다면 전용 환경에서 실행하고 모든 터미널에서 `export BOOK_DOMAIN=74`처럼 비어 있는 번호를 동일하게 선택한다.

**터미널 A.** 먼저 Python 관절로 연결을 검증한다.

```bash
bash policy/ros.sh bridge --bridge "python3 -u -m policy.virtual"
```

상위 폴더 설명대로 QEMU 이미지를 준비한 뒤에는 A를 종료하고 다음 명령으로 대체한다. 이 명령이 직접 `python3 -u run.py --stdio`를 시작하므로 하위 프로세스를 따로 띄우지 않는다. 표준 출력에 준비 신호 `READY`가 들어온 뒤에만 명령을 구독한다.

```bash
bash policy/ros.sh bridge
```

**터미널 B.** 브리지 로그의 READY를 확인한 뒤 기록을 먼저 시작한다.

```bash
bash policy/ros.sh record joint_run
```

**터미널 C.** 목표를 +600 mrad로 시작하고 명령 50회 뒤 −600 mrad로 바꾼다. 총 125회 발행한 뒤 종료한다. 명령 간격의 목표값은 40 ms다.

```bash
bash policy/ros.sh policy --goal 600 --steps 125 --flip 50
```

시작할 때 정책은 첫 위치를 받을 때까지 0 mrad 명령을 보낸다. 이것도 실제 가상 명령이므로 초기 위치를 0으로 둔 실습에서 사용한다. 실행 중 상태가 120 ms 이상 낡으면 정책이 발행을 중단한다. 브리지는 오래된 명령을 버린다. 두 노드가 쓰는 시각은 같은 호스트에서 얻는다. MCU는 마지막 수용 시각부터 별도로 150 ms 기한을 검사한다.

정책 종료 뒤에도 A와 B를 잠시 유지한다. A에서 HOLD를 확인하고 B를 Ctrl+C로 닫은 뒤 A를 닫는다. 새로운 이름으로 기록해 두 하위 장치의 결과를 구분한다.

## 5. 기록과 재생을 분리해 장애 원인을 찾는다

기록한 네 토픽의 형식과 개수를 확인한다. 구독자가 연결되기 전 일부 표본이 빠질 수 있다. 초기 0 명령과 종료 뒤 HOLD 통지 때문에 명령·목표·관절 상태의 개수가 항상 같지는 않다.

```bash
bash policy/ros.sh info joint_run
```

별도 터미널에서 다음 두 명령을 각각 실행한다. 재생은 원본의 절반 속도로 진행하며 이름을 `/review/` 아래로 바꿔 현재 제어 토픽과 분리한다. 마지막 HOLD를 확인한 뒤 echo를 Ctrl+C로 종료한다.

```bash
bash policy/ros.sh topic echo /review/status std_msgs/msg/String
bash policy/ros.sh replay joint_run
```

**측정 과제.** 연속한 수용 응답의 MCU 틱 차이를 20개 이상 표로 만든다. 평균, 최댓값, 40 ms 초과 횟수를 비교한다. 마지막 수용과 HOLD의 틱 차이가 150 ms 이상인지 확인한다. 가상 머신이나 호스트가 늦게 깨어나면 보고 시각이 경계를 넘을 수 있다. ROS 헤더와 MCU 틱은 원점과 진행 속도가 다를 수 있으므로 둘을 그대로 빼서 전송 지연으로 표시하지 않는다.

**검토 질문.** 재생을 반속으로 하면 왜 기록된 MCU 주기는 두 배로 바뀌지 않는가? 재생기가 바꾸는 것은 메시지를 다시 전달하는 간격이다. 메시지 안에 저장된 틱은 과거 값으로 남는다. 새 정책이 명령을 바꾸었을 때의 결과를 보려면 관절을 다시 초기화하고 폐루프로 실행해야 한다.

## 6. 실패를 재현하고 증거를 남긴다

- `policy.json`을 찾지 못하면 현재 위치가 `platform/`인지 확인한다. 다른 폴더에 학습했다면 정책 실행에 `--model trial_2/policy.json`을 붙인다.
- 정책이 첫 상태를 기다리면 `bash policy/ros.sh topic list -t`와 `bash policy/ros.sh topic info /joint_commands -v`로 타입과 구독 노드를 확인한다. 기록기도 구독자이므로 브리지 이름을 확인한다.
- `feedback expired`가 나오면 명령이 중단된 시각부터 거꾸로 추적한다. `/lab/status`의 오류·순번 공백, 브리지 프로세스의 표준 오류와 호스트 부하를 확인하고 정책과 가상 장치를 재시작한다. MCU 기한을 늘려 측정 실패를 감추지 않는다.
- MCAP 저장 오류가 나면 Jazzy의 rosbag2 MCAP 플러그인을 확인한다. 기록 폴더가 이미 있다면 새 이름으로 시작하고 info와 replay에도 같은 이름을 쓴다.

보고서에는 시연 CSV의 첫 세 행, 학습 계수, 세 정책의 오차표, 시험별 가상 장치 종류, 명령과 응답 한 쌍, HOLD 직전·직후 틱을 남긴다. 이상적인 Python 시간축에서 얻은 수치와 ROS 2·QEMU 실행에서 측정한 수치를 구분한다. 실제 모터 응답, 하드 실시간 보장, 영상 정책의 성능은 이 실험으로 입증할 수 없다.

## 참고 과정과 실습에 반영한 내용

1. [Hugging Face Robotics Course · LeRobotDataset](https://huggingface.co/learn/robotics-course/en/unit1/3)의 시간 순서와 에피소드 개념을 따라 관측·명령과 다음 관측을 한 행에 기록한다. 여기서 쓰는 소형 CSV는 독립적인 교육용 형식이다.
2. [MIT Underactuated Robotics · Imitation Learning](https://underactuated.mit.edu/imitation.html)의 행동 복제 설명을 바탕으로 상태에서 행동을 예측하는 문제를 1계수 회귀로 줄여 손계산과 코드가 맞는지 확인한다.
3. [LeRobot · Imitation Learning on Real-World Robots](https://huggingface.co/docs/lerobot/en/il_robots)의 시연 수집, 기록 검토, 학습, 저장한 정책의 재실행 순서를 적용한다. 실물 시연은 합성 제어기로 대체했다.
4. [ROS 2 Jazzy · 토픽 이해](https://github.com/ros2/ros2_documentation/blob/jazzy/source/Tutorials/Beginner-CLI-Tools/Understanding-ROS2-Topics/Understanding-ROS2-Topics.rst)와 [rclpy 발행자 예제](https://github.com/ros2/examples/blob/jazzy/rclpy/topics/minimal_publisher/examples_rclpy_minimal_publisher/publisher_member_function.py)를 따라 주기 타이머와 구독 콜백을 나누고 노드 간 연결을 CLI로 점검한다.
5. [JointState](https://github.com/ros2/common_interfaces/blob/jazzy/sensor_msgs/msg/JointState.msg)와 [JointTrajectoryPoint](https://github.com/ros2/common_interfaces/blob/jazzy/trajectory_msgs/msg/JointTrajectoryPoint.msg)의 회전 관절 단위 규약에 맞춰 브리지 경계에서 rad와 mrad를 변환한다.
6. [ROS 2 Jazzy · 데이터 기록과 재생](https://github.com/ros2/ros2_documentation/blob/jazzy/source/Tutorials/Beginner-CLI-Tools/Recording-And-Playing-Back-Data/Recording-And-Playing-Back-Data.rst)과 [rosbag2 재생 옵션](https://github.com/ros2/rosbag2/blob/jazzy/ros2bag/ros2bag/verb/play.py)을 참고해 다중 토픽 기록, 정보 확인, 이름을 바꾼 반속 재생을 과제로 구성했다.
