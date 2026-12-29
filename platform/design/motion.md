# 로봇 기구학과 궤적 제어, ROS 2 연동

## 실습 13 · 2축 로봇 팔의 순기구학과 역기구학

팔 끝을 어깨 기준으로 오른쪽 260 mm, 위쪽 60 mm인 A점에 놓고 싶다. 하지만 앞서 만든 제어기가 받는 목표는 거리가 아니라 각도다. 같은 제어기를 어깨와 팔꿈치에 하나씩 두고, 각각 줄 목표 각도를 계산해 보자. 팔 끝이 원하는 지점에 도달하도록 **역기구학**으로 목표 각도를 구하고, 제어기에서 받은 위치는 **순기구학**으로 다시 좌표로 바꾼다.

링크 길이를 각각 180 mm와 140 mm로 둔다. 어깨 회전은 x축을 기준으로 반시계 방향이 양수다. 팔꿈치는 위팔에 대한 상대 회전이다. 두 인코더가 0을 가리킬 때도 팔꿈치가 1.2 rad 구부러져 있다. 이렇게 정한 영점 덕분에 ±0.8 rad 범위에서 팔을 완전히 편 특이 자세를 피할 수 있다.

## 좌표 변환 식을 직접 유도하기

위팔의 각도를 a, 팔꿈치의 상대 각도를 b라고 하자. 입력 단위를 mrad로 정했으므로 `a = q₁ / 1000`, `b = 1.2 + q₂ / 1000`이다. 팔꿈치까지의 변위와 팔꿈치에서 공구까지의 변위를 같은 좌표계에서 더한다.

```text
x = 180 cos(a) + 140 cos(a + b)
y = 180 sin(a) + 140 sin(a + b)
```

인코더가 (0, 0)일 때의 공구 좌표는 약 (230.73, 130.49) mm다. 두 번째 항에 상대 각도 b만 넣었다면 어깨가 움직여도 둘째 링크가 바닥을 기준으로 같은 방향을 유지하게 된다. `arm/geometry.py`의 `chain`은 팔꿈치와 공구 끝의 좌표를 함께 반환한다.

반대 방향으로는 원점부터 목표까지의 거리와 두 링크가 만드는 삼각형에 코사인 법칙을 적용한다. b가 양수인 해를 택하고 전체 방향에서 삼각형이 만드는 각을 뺀다.

```text
d = (x² + y² − 180² − 140²) / (2 × 180 × 140)
b = acos(d)
a = atan2(y, x) − atan2(140 sin(b), 180 + 140 cos(b))
q₁ = round(1000 a)
q₂ = round(1000 (b − 1.2))
```

`d`가 −1에서 1 사이에 들어야 삼각형을 만들 수 있다. 그다음 두 관절의 구동 범위를 검사한다. (330, 0)은 두 링크 길이의 합보다 멀다. (320, 0)은 기하학적으로는 닿지만 완전히 펴야 하므로 현재 관절 범위에서 닿지 않는다. 두 경우를 `inverse`가 어떻게 구분하는지 살펴본다.

시작 코드 ZIP에서는 위 식으로 `arm/geometry.py`의 `inverse`를 먼저 완성한다. 반환 순서는 어깨, 팔꿈치 순이다.

```bash
python3 -m arm.geometry
python3 -m arm.motion
python3 -m arm.demo --mode control
```

| 작업점 | 좌표(mm) | 목표 관절 위치(mrad) |
| --- | --- | --- |
| A | 260, 60 | −280, −20 |
| B | 210, 180 | 250, −137 |
| C | 190, 70 | −388, 591 |

## 이동 경로에 시간을 부여하기

점 사이의 직선은 **경로**다. 그 선 위에서 언제 어디에 있을지를 정하면 **궤적**이 된다. `line`은 시작점에서 끝점까지의 진행률을 `s(u) = 3u² − 2u³`으로 정한다. 정규화한 시간 u가 0과 1일 때 기울기가 모두 0이라 각 작업점에서 부드럽게 출발하고 도착하도록 기준을 만들 수 있다.

각 구간은 이동 24회와 정지 12회로 구성된다. 기본 40 ms 간격으로 작업점 세 개를 순서대로 처리하면 108개 명령 쌍을 만든다. 각 표본에서 좌표를 각도로 바꿔 4단계의 피드백 함수에 넣는다. `arm/out/pc-control.csv`의 `ref_x_mm`와 `x_mm`를 비교해 계획과 관측의 차이를 읽는다.

```bash
python3 -m arm.demo --steps 48 --name slower
python3 -m arm.demo --point 240,100 --point 260,60 --name two-points
```

이동에 쓸 표본을 두 배로 늘리면 기본 경로에서 최대 추종 오차가 약 16.43 mm에서 8.47 mm로 줄어든다. 반면 정지 구간 끝의 오차는 거의 같다. 각 지점에서 멈춰 검사하는 장치와 이동 중에 선을 그리는 장치가 서로 다른 성능 지표를 쓰는 이유다.

## 실습 14 · ROS 2 JointState 메시지의 발행과 구독

한 기판에서 두 관절을 독립된 두 구조체로 관리한다. 브리지 `arm/board.py`는 첫째 관절에 C, 둘째 관절에 D를 사용한다. 먼저 C의 응답이 돌아오고 나서 D를 보낸다. 각 관절의 제어 응답은 순서대로 오므로 두 위치 사이에 짧은 시차가 생긴다. 아래 명령으로 이 응답들을 먼저 관찰한다.

```bash
python3 check.py 5
python3 -m arm.demo --chain --serial "$PORT" --mode control
head -4 arm/out/nucleo-control.csv
grep -E ',TX,|,MCU,S ' arm/out/nucleo-control-uart.csv | head -8
```

`arm/arm.urdf`에서 위팔과 아래팔 길이는 m 단위로, 회전각은 rad 단위로 표현한다. 팔꿈치의 기준 방향은 관절의 `origin`에 1.2 rad로 한 번만 반영한다. `JointState.position`에는 인코더 각도 자체를 넣는다. 이 모형은 링크 연결과 좌표를 표현한다. 힘이나 물체와의 접촉을 해석할 때는 질량과 관성, 구동기 특성도 추가해야 한다.

### 한 시각의 자세를 만드는 관측 요청

[ROS 2 JointState의 메시지 정의](https://github.com/ros2/common_interfaces/blob/jazzy/sensor_msgs/msg/JointState.msg)는 한 메시지에 담긴 상태가 같은 시각에 관측된 값이라고 정한다. `--ros`를 쓰면 매 주기마다 두 명령을 보내기 직전에 `J` 요청을 추가한다. MCU가 같은 시각으로 두 축을 갱신한 뒤 두 위치를 한꺼번에 복사한다. 응답 `J 2289 -111 18`의 의미는 같은 기판에서 2289 ms에 기록한 어깨 −111 mrad와 팔꿈치 18 mrad다.

이 요청은 제어 목표를 갱신하지 않는다. 명령이 수용된 시점의 응답은 이전처럼 제어기의 입력으로 쓰며, 동시 관측은 ROS 메시지와 별도의 `-states.csv`에 저장한다. 실제 작업에서는 어느 기록을 사용했는지 밝히고 시각을 기준으로 대조한다.

### ROS 2로 관측하고 재생하기

ROS 2 Jazzy가 있는 PC에서는 터미널 두 개를 `platform`에 열고 아래 환경 설정을 양쪽에서 실행한다. 관측기를 먼저 실행한 뒤 다른 쪽에서 재생한다. 제공 기록을 쓰면 QEMU 없이도 링크 좌표를 계산할 수 있다.

```bash
source /opt/ros/jazzy/setup.bash
export ROS_DOMAIN_ID=73 ROS_AUTOMATIC_DISCOVERY_RANGE=LOCALHOST
```

```bash
# 터미널 A
python3 -m arm.ros --count 108
```

```bash
# 터미널 B · 제공 기록 재생
python3 -m arm.ros --replay samples/arm-qemu-states.csv
```

`/arm/joint_states`에 관절 이름과 위치가 도착한다. 관측기는 이름으로 순서를 맞추고 팔 끝 좌표를 출력한다. 마지막 줄은 `108,190.002,69.933`에 가깝다. 실시간 경로에서는 관측기를 다시 실행하고 B에서 `python3 -m arm.demo --chain --serial "$PORT" --mode control --ros`를 사용한다. 실시간 발행에서는 ROS 시계로 관측 요청을 보낸 시각과 응답을 받은 시각의 중간을 추정 시각으로 사용한다. 각 시각은 `arm/out/nucleo-control-states.csv`의 request_ns와 reply_ns에 남는다. 전송과 처리 시간이 비대칭이면 실제 관측과 차이가 생긴다. mcu_ms는 기판의 독립된 32비트 밀리초 카운터다. `--replay`는 파일의 관절 순서를 유지하면서 현재 PC 기준의 새 시각을 붙인다.

### 관절 상태를 직접 기록하기

세 번째 터미널에 같은 ROS 2 환경과 도메인 번호를 지정하고 `ros2 bag record -s mcap -o arm/out/joints-run1 --topics /arm/joint_states`를 실행한다. 기록이 시작된 다음 B에서 실시간 경로를 실행한다. 완료 후 기록 터미널에서 Ctrl+C를 눌러 닫고 `ros2 bag info arm/out/joints-run1`로 토픽과 수를 확인한다. 같은 폴더명을 덮어쓰지 않도록 새 실행에는 새 이름을 사용한다. A의 관찰기를 다시 열고 `ros2 bag play arm/out/joints-run1`로 재생할 수 있다.

발행 전에 기록기의 준비 상태를 확인한다. 한 번의 기본 경로는 메시지 108개다. 관측 노드의 출력과 rosbag2 재생 결과에서 36·72·108번째 위치를 비교한다. 목표 좌표와 명령이 필요한 15단원에서는 제어용 `nucleo-control.csv`를 사용한다. 이 파일의 step은 0부터, `nucleo-control-states.csv`의 frame은 1부터 시작한다.

## 실습 15 · PC 시뮬레이션과 STM32 실행 기록의 궤적 오차 분석

```bash
python3 -m arm.demo --mode control
python3 -m arm.inspect arm/out/nucleo-control.csv --compare arm/out/pc-control.csv --sample 48
```

PC 모형은 매번 40 ms가 지난다고 계산한다. 펌웨어는 경과한 시간을 직접 읽는다. 목표로 충분히 빨리 이동한 경우에는 두 기록이 같을 수 있다. 차이가 있다면 첫 번째로 다른 관측과 그 직전의 두 명령을 찾아 시간 간격을 확인한다. 이 비교를 마치면 같은 모형으로 여러 목적지의 동작을 반복해 시연을 만들 수 있다.

## 설계 응용

경로의 꼭짓점을 하나 추가해 보고 직선으로 보간한 경로와 두 각도를 각각 보간한 경로를 비교한다. 시작점과 끝점이 같아도 중간에 그리는 선은 달라진다. 검사대, 펜 플로터, 카메라 위치 조정 장치 중 하나를 고르고 어떤 경로가 더 적합한지 결정한다.

[Modern Robotics의 시간 스케일링 강의](https://modernrobotics.northwestern.edu/nu-gm-book-resource/9-1-and-9-2-point-to-point-trajectories-part-2-of-2/)에서 다른 궤적 법칙을, [종합설계 수업](https://hades.mech.northwestern.edu/index.php/Mobile_Manipulation_Capstone)에서 모형, 궤적 생성기와 피드백 제어기를 결합하는 과정을 더 공부할 수 있다.

[다음 단계 · 로봇 모방 학습과 엣지 추론](edge-ai.md)