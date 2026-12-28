# 한 관절에서 영상과 언어로 지시하는 로봇까지

QEMU의 Linux와 Zephyr를 ROS 2 Jazzy에 연결해 정책 125회 실행에서 가상 관절 상태 127건을 기록하고 재생했다. 초기 위치 확인과 종료 뒤 HOLD도 상태를 만든다. 아래의 ACT·VLA 훈련과 실물 구동은 별도 검증 대상이다.

## 1. 장치를 바꿔도 유지할 계약

QEMU 이미지를 준비하고 `platform/`에서 학습한다. 나머지 세 명령은 각각 다른 터미널에서 순서대로 시작한다.

```bash
python3 -m policy.train
bash policy/ros.sh bridge
bash policy/ros.sh record reference_run
bash policy/ros.sh policy --goal 600 --steps 125 --flip 50
```

HOLD 뒤 기록기를 종료하고 `bash policy/ros.sh info reference_run`으로 토픽별 개수를 확인한다. 정책 변경 시에는 새 명령이 다음 관측에 반영되도록 장치도 다시 실행한다.

| 경계 | 값과 단위 | 검증할 내용 |
| --- | --- | --- |
| /lab/goal_mrad | 목표 ±600 mrad | 50회 뒤 부호 전환 |
| /joint_commands | virtual_joint 절대 위치 rad | 첫 정책 출력 0.450 rad |
| /joint_states | 관측 위치 rad | 시각과 실제 추종 방향 |
| /lab/status | 순번·적용값·위치·틱·모드 | 하위 제한과 HOLD 시점 |

## 2. 기구와 제어 소프트웨어를 분리한다

URDF에서 고정 링크와 길이 0.30 m인 링크를 회전 관절 `virtual_joint`로 잇는다. 축을 (0, 0, 1)로 두고 영점에서 링크가 x축을 향하게 한다. +0.6 rad에서 끝점이 약 (0.248, 0.169) m이고 −0.6 rad에서 y만 반전되어야 한다. 불일치하면 축 방향과 원점을 점검한다.

[ros2_control 하드웨어 구성 절차](https://control.ros.org/jazzy/doc/ros2_control/hardware_interface/doc/writing_new_hardware_component.html)를 따라 위치 상태와 명령 인터페이스를 정의한다. `read()`는 최근 유효 응답의 위치를 읽고, 제어기 갱신 뒤 `write()`는 절대 위치를 mrad로 변환해 보낸다. 한 점 명령을 받는 제어기와 상태 발행기를 설정하고 기존 rclpy 브리지의 중복 발행을 막는다.

MuJoCo 경로에서는 같은 이름의 힌지와 위치 구동기를 만들고 질량·관성·감쇠와 작동 범위를 명시한다. [MuJoCo의 URDF 변환 범위](https://mujoco.readthedocs.io/en/stable/modeling.html#urdf-extensions)를 확인하고 빠진 구동기 설정은 MJCF에 보완한다. 1 ms씩 40회 계산하는 동안 상위 목표를 유지한다. 기존 모형은 이동량을 매 틱 제한하지만 물리 모형은 힘과 관성으로 가속하므로 두 경로의 오버슈트와 정착 시간을 따로 잰다.

## 3. 시연을 다시 학습할 수 있게 수집한다

[Hugging Face Robotics Course의 에피소드 구조](https://huggingface.co/learn/robotics-course/en/unit1/3)를 따라 장면 초기화부터 종료까지 한 묶음으로 저장한다. 현재 CSV 첫 행에서 시연 명령은 180 mrad, 다음 관측은 160 mrad다. 행동 정답에는 180을 쓰고 160은 환경이 어떻게 반응했는지 검산할 때 쓴다.

- 영상, 관절 상태, 작업 문장, 시연 행동에 에피소드 번호와 시각을 붙인다. 노출 시각과 호스트 수신 시각을 구분하고 허용 오차 밖의 짝은 누락으로 남긴다.
- [LeRobot의 기록·재생·학습 절차](https://huggingface.co/docs/lerobot/en/il_robots)를 참고해 입력 특징과 행동 단위, 카메라 이름과 주파수를 명시한다. 교재 CSV를 그대로 LeRobot 데이터로 간주하지 않는다.
- 같은 장면의 인접 프레임은 한 세트에 유지한다. 새 배경과 지시 조합은 최종 시험용으로 남기고 정규화 통계는 훈련 세트에서만 구한다.

## 4. 정책이 판단하는 내용과 실행 시점을 나눈다

[ACT 원 논문](https://arxiv.org/abs/2304.13705)의 핵심은 미래의 여러 행동을 묶어 예측하는 것이다. [SmolVLA](https://huggingface.co/docs/lerobot/en/smolvla)는 영상과 관절 상태에 자연어 지시를 더해 행동을 결정한다. VLA도 행동 묶음을 출력할 수 있다. 한쪽은 예측의 시간 구조, 다른 쪽은 판단에 쓰는 정보에 관한 구분이다.

25 Hz에서 8개 행동은 320 ms 분량이다. 첫 행동 시각을 관측 순간으로 정하고 추론 뒤 전송 여유를 5 ms 확보한다고 하자. 처음 관측한 때부터 명령을 적용하기까지 120 ms 미만이어야 한다면 실제 쓸 수 있는 시점은 얼마나 남을까?

```python
for ready in (35, 67, 76, 125):
    usable = [t for t in range(0, 320, 40) if ready + 5 <= t < 120]
    print(ready, usable)
```

35 ms에는 40·80 ms, 67 ms에는 80 ms만 남는다. 76 ms와 125 ms에는 후보가 없다. 이때 과거 명령에 새 시각을 붙이면 만료 검사가 무력해진다. 원 관측 시각을 보존하고 유효한 새 계획이 없으면 발행을 중단한다. 하위 MCU는 마지막으로 수용한 명령에서 150 ms가 지나면 HOLD에 들어간다.

## 5. 무엇을 제출하면 완료인가

같은 화면에 좌우 표식을 두고 지시만 바꾼 쌍과 표식 위치까지 뒤바꾼 쌍을 만든다. 숫자 목표를 받는 기존 정책은 추종 기준선으로 쓰고 언어 이해 점수에서는 제외한다. 지시 해석에 성공해도 추종에 실패할 수 있으므로 대상 선택 성공률과 위치 오차를 따로 보고한다.

두 모형의 좌표 검산표, 재생 가능한 에피소드, 조건별 성공·시도 수, 추론 지연의 중앙값과 95백분위수, 만료 폐기 수와 HOLD 전후 기록을 제출한다. 미실행 모델은 미측정으로 남긴다. 실패 한 건에서 처음 기대값과 달라진 경계를 밝힌다.
