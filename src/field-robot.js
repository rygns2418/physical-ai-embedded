window.FIELD[13] = {
  "title": "가상 체커보드의 위치를 OpenCV로 복원하기",
  "env": "Python 3.11~3.13 · NumPy 2.2.6 · OpenCV 4.12 · CPU",
  "aim": "한 변 30 mm인 가상 체커보드의 내부 교점 24개를 카메라에 투영한다. 3차원 점과 픽셀 대응으로 보드의 자세를 복원한 뒤, 교점 간격을 잘못 기록해도 영상 오차가 작게 나오는 이유를 확인한다.",
  "steps": [
    [
      "환경 준비",
      "전용 폴더에서 시작한다. Linux용 명령이다. Windows에서는 py -m venv .venv로 만들고 이후 python 대신 .venv\\Scripts\\python.exe를 사용한다.",
      `python3 -m venv .venv
. .venv/bin/activate
python -m pip install numpy==2.2.6 opencv-python-headless==4.12.0.88`
    ],
    [
      "camera.py",
      "작업 폴더의 camera.py에 저장한다. 렌즈 왜곡은 0으로 가정한다. r0는 회전 벡터, t0는 카메라 기준의 보드 원점 위치(m)다. 같은 영상 좌표 uv를 두 추정에 모두 사용한다.",
      `import numpy as np
import cv2
K = np.array([[600., 0., 320.], [0., 600., 240.], [0., 0., 1.]])
D = np.zeros(5)
grid = np.array([[x*.030, y*.030, 0.] for y in range(4)
                 for x in range(6)], dtype=np.float64)
r0 = np.array([.15, -.08, .04])
t0 = np.array([-.05, -.04, .65])
uv, _ = cv2.projectPoints(grid, r0, t0, K, D)
for scale in (1., 2.):
    model = grid*scale
    ok, r, t = cv2.solvePnP(model, uv, K, D,
                            flags=cv2.SOLVEPNP_ITERATIVE)
    assert ok
    back, _ = cv2.projectPoints(model, r, t, K, D)
    rms = np.sqrt(np.mean(np.sum((back-uv)**2, axis=-1)))
    print(f"pitch={30*scale:.0f} mm z={t[2,0]:.4f} m rms={rms:.6f} px")
    assert abs(t[2,0]-scale*t0[2]) < 1e-5 and rms < 1e-4`
    ],
    [
      "결과 비교",
      "교점 간격만 두 배로 바꿨을 때 추정한 깊이와 재투영 오차의 변화를 먼저 예측한다.",
      "python camera.py"
    ]
  ],
  "verify": "기준 간격 30 mm에서는 z=0.6500 m, 60 mm에서는 z=1.3000 m다. 두 경우 모두 재투영 RMS는 0.0001 px 미만이다. 크기와 거리를 같은 비율로 늘려도 투영 비율은 유지된다. 실제 길이를 복원하려면 독립적으로 검증한 보드 치수가 필요하다.",
  "fix": "모델 점과 이미지 점의 나열 순서를 다르게 하면 대응이 틀어진다. 두 순서를 행 우선으로 맞추고, 카메라가 보는 점의 z가 양수인지 확인한다. 이 실험은 잡음을 넣지 않은 기하 검산이다.",
  "link": [
    "OpenCV · solvePnP와 좌표 변환",
    "https://docs.opencv.org/4.x/d5/d1f/calib3d_solvePnP.html"
  ]
};

window.FIELD[14] = {
  "title": "ROS 2에서 관절각을 발행하고 기록 재생하기",
  "env": "Ubuntu 24.04 · ROS 2 Jazzy Desktop 및 rosbag2 설치 환경 · Bash 터미널 A와 B",
  "aim": "가상 관절각 0.25 rad를 10 Hz로 20번 보내고 기록한다. 발행자를 종료한 뒤 기록에서 보낸 데이터의 형식과 값을 원본과 대조한다. 같은 컴퓨터의 실습 전용 도메인에서만 실행한다.",
  "steps": [
    [
      "두 터미널의 통신 조건 통일",
      "두 창에서 각각 실행한다. 81은 예시 도메인 번호다. 다른 장치와 공유하지 않는 번호로 통일한다. 두 창 모두 같은 빈 작업 폴더에서 시작한다.",
      `source /opt/ros/jazzy/setup.bash
export ROS_DOMAIN_ID=81
export ROS_AUTOMATIC_DISCOVERY_RANGE=LOCALHOST
ros2 interface show std_msgs/msg/Float64`
    ],
    [
      "A · 기록 시작",
      "터미널 A에서 구독을 준비한다. 명령이 실행 중인 채로 B로 이동한다.",
      "ros2 bag record -o axis_run --topics /virtual_pan"
    ],
    [
      "B · 20개 발행",
      "기록기가 연결될 때까지 기다린 다음 발행한다. 마지막 메시지를 보낸 후 B가 종료되면 A에서 Ctrl+C로 기록을 끝낸다.",
      "ros2 topic pub -r 10 --times 20 -w 1 /virtual_pan std_msgs/msg/Float64 \"{data: 0.25}\""
    ],
    [
      "A · 기록 확인과 수신 대기",
      "정보 출력에서 메시지 수와 형식을 확인한다. 이어지는 echo가 대기하면 B로 이동한다.",
      `ros2 bag info axis_run
ros2 topic echo /virtual_pan std_msgs/msg/Float64 --once`
    ],
    [
      "B · 0.5배속 재생",
      "이전 발행자가 종료됐는지 확인하고 재생을 시작한다. A가 출력하는 값은 첫 수신 표본이다.",
      "ros2 bag play axis_run --rate 0.5"
    ]
  ],
  "verify": "정상 기록의 예상 결과는 /virtual_pan, std_msgs/msg/Float64, 메시지 20개다. A의 재생 화면에 data: 0.25가 한 번 나타나고 echo가 종료된다. 첫 표본부터 마지막까지 간격은 19개이므로 원본 약 1.9초가 재생에서는 약 3.8초가 된다.",
  "fix": "B가 구독자를 기다리면 양쪽 ROS_DOMAIN_ID와 토픽 이름을 확인한다. 폴더가 이미 있으면 axis_run_2처럼 새 이름으로 바꾸고 info와 play에도 적용한다. Float64에는 촬영 시각 필드가 없으므로 이 기록만으로 센서 지연을 계산할 수 없다.",
  "link": [
    "ROS 2 Jazzy · rosbag2 기록과 재생",
    "https://docs.ros.org/en/jazzy/Tutorials/Beginner-CLI-Tools/Recording-And-Playing-Back-Data/Recording-And-Playing-Back-Data.html"
  ]
};

window.FIELD[16] = {
  "title": "PyTorch로 가상 회전대의 시연을 모방하기",
  "env": "Python 3.11~3.13 · PyTorch 2.8.0 CPU · Ubuntu 또는 Windows x64",
  "aim": "각도 오차에서 각속도를 출력하는 정책의 가중치 하나를 학습한다. 시연에서 보지 못한 초기 오차 세 개에서 폐루프로 실행하고, 20단계 뒤의 오차가 0.001 rad보다 작은지 확인한다.",
  "steps": [
    [
      "CPU 실행 환경 준비",
      "다른 실습과 분리한 폴더에서 설치한다. Linux용 명령이다. Windows에서는 py -m venv .venv로 만들고 이후 python 대신 .venv\\Scripts\\python.exe를 사용한다.",
      `python3 -m venv .venv
. .venv/bin/activate
python -m pip install numpy==2.2.6
python -m pip install torch==2.8.0 --index-url https://download.pytorch.org/whl/cpu`
    ],
    [
      "imitate.py",
      "작업 폴더의 imitate.py에 저장한다. e는 관측 오차(rad), u는 전문가의 각속도(rad/s)다. 입력을 0.1로 나누므로 실제 비례 이득을 읽을 때도 학습한 가중치를 0.1로 나눈다.",
      `import torch
from torch import nn

torch.manual_seed(7)
torch.set_num_threads(1)
e = torch.tensor([[-.2],[-.1],[.1],[.2]])
u = torch.tensor([[-1.2],[-.6],[.6],[1.2]])
model = nn.Linear(1,1,bias=False)
nn.init.zeros_(model.weight)
optimizer = torch.optim.SGD(model.parameters(), lr=.1)
for step in range(25):
    prediction = model(e/.1)
    loss = ((prediction-u)**2).mean()
    optimizer.zero_grad()
    loss.backward()
    optimizer.step()

with torch.no_grad():
    gain = model.weight.item()/.1
    print(f"gain={gain:.4f}")
    assert abs(gain-6.) < .001
    for initial in (-.30, .15, .35):
        error = initial
        for k in range(20):
            x = torch.tensor([[error/.1]])
            command = model(x).clamp(-1.2,1.2).item()
            error -= .05*command
        print(f"initial={initial:.2f} final={error:.6f}")
        assert abs(error) < .001`
    ],
    [
      "학습과 독립 평가",
      "25번의 학습 갱신과 20번의 제어 갱신은 서로 다른 반복이다. 학습 이후 가중치는 고정하고 평가 때마다 초기 오차를 바꾼다.",
      "python imitate.py"
    ]
  ],
  "verify": "gain=6.0000이 예상된다. 초기 −0.30, 0.15, 0.35 rad에서 최종 오차는 각각 약 −0.000293, 0.000120, 0.000395 rad다. 같은 이득의 비례 제어와 대조하면 합성 시연을 얼마나 정확히 복원했는지 판단할 수 있다.",
  "fix": "평가에서만 입력을 0.1로 나누는 부분을 생략하면 실제 이득이 1/10로 줄어 오차 기준을 통과하지 못한다. 학습과 실행 전처리를 일치시킨다. 이 작은 선형 정책의 평가는 영상·언어 모델의 성능을 뜻하지 않는다.",
  "link": [
    "PyTorch · 최적화와 학습 반복",
    "https://docs.pytorch.org/tutorials/beginner/basics/optimization_tutorial.html"
  ]
};

window.FIELD[18] = {
  "title": "표적 추종 회전대의 통합 시험과 장애 재현",
  "env": "Python 3.10 이상 · 표준 라이브러리 · 가상 장치 전용",
  "aim": "20 Hz 카메라, 이진 관측 프레임, 100 Hz 가상 제어기와 정책 두 개를 하나의 폐루프로 연결한다. 시험마다 첫 1초를 제외한 오차를 평가하고 순서·수명·길이 검사가 서로 다른 결함을 잡는지 확인한다.",
  "steps": [
    [
      "판정 조건 고정",
      "빈 실습 폴더에서 Python 버전을 확인한다. 아래 실험은 기본 이득 4와 시연으로 얻은 이득을 속도 0.10, 0.18 rad/s에서 각각 시험한다. 정상 조건의 RMS 기준은 0.04 rad다. Windows에서는 python3 대신 py를 쓴다.",
      "python3 --version"
    ],
    [
      "tracker.py",
      "작업 폴더의 tracker.py에 저장한다. 합성 카메라는 22~24번 프레임을 누락하고 30번과 40번을 지연시키며 50번은 잘라 보낸다. 원래 관측과 소비 시각의 차이와 마지막 수용 번호를 따로 검사한다.",
      `from math import atan, tan, sqrt, pi
from struct import Struct
wire = Struct(">HIH")
demo = [(-.2,-1.2), (-.1,-.6), (.1,.6), (.2,1.2)]
learned = sum(x*y for x,y in demo)/sum(x*x for x,y in demo)

def simulate(k, v, inject, log=False):
    q, cmd = 0., 0.
    last, stamp = -1, None
    queue, errors, idle = {}, [], []
    rejected = {"seq":0, "ttl":0, "length":0}
    for now in range(0, 4000, 10):
        target = .2 + v*now/1000
        e = target-q
        if now % 50 == 0:
            seq = now // 50
            assert abs(e) < pi/2
            u = round(320 + 500*tan(e))
            assert 0 <= u < 640
            frame = wire.pack(seq, now, u)
            delay = 0
            if inject:
                if seq in (22,23,24):
                    frame = None
                elif seq == 30:
                    delay = 70
                elif seq == 40:
                    delay = 120
                elif seq == 50:
                    frame = frame[:-1]
            if frame is not None:
                queue.setdefault(now+delay, []).append(frame)
        for raw in queue.pop(now, []):
            if len(raw) != wire.size:
                rejected["length"] += 1
                continue
            n, t, pixel = wire.unpack(raw)
            if not 0 <= now-t <= 80:
                rejected["ttl"] += 1
                continue
            if n <= last:
                rejected["seq"] += 1
                continue
            last, stamp = n, t
            cmd = max(-1.2, min(1.2, k*atan((pixel-320)/500)))
        if stamp is None or now-stamp > 80:
            cmd = 0.
            idle.append(now)
        if log and 1120 <= now <= 1260:
            print(now, last, now-stamp, round(cmd, 3))
        if now >= 1000:
            errors.append(e)
        q += cmd*.01
    rms = sqrt(sum(x*x for x in errors)/len(errors))
    return rms, max(map(abs, errors)), idle, rejected

for k in (4., learned):
    for v in (.10, .18):
        rms, peak, idle, bad = simulate(k, v, False)
        print(f"k={k:.1f} v={v:.2f} rms={rms:.4f} pass={rms<=.04}")
        assert not idle and sum(bad.values()) == 0
rms, peak, idle, bad = simulate(learned, .18, True)
print(f"fault rms={rms:.4f} peak={peak:.4f}", bad)
print("idle ms", idle)
assert idle == list(range(1140,1250,10)) + [1540,2040,2540]
assert bad == {"seq":1, "ttl":1, "length":1}
assert simulate(learned,.18,False)[0] <= .04
print("regression OK")`
    ],
    [
      "정상·장애 실행",
      "assert가 동작하도록 Python 최적화 옵션 없이 실행한다. 정상 조건 네 줄과 장애 주입 결과를 나누어 해석한다.",
      "python3 tracker.py"
    ],
    [
      "장애 구간 확대",
      "tracker.py의 맨 아래에 다음 한 줄을 추가하고 다시 실행한다. 출력 열은 시각(ms), 마지막으로 채택한 순번, 촬영 후 경과 시간(ms), 명령 각속도(rad/s)다.",
      "simulate(learned, .18, True, log=True)"
    ]
  ],
  "verify": "빠른 표적에서 기본 정책의 RMS는 약 0.0451 rad로 기준을 넘고, 학습 정책은 약 0.0306 rad로 통과한다. 장애 시험에서는 seq, ttl, length 거부가 각각 한 건이다. 1,140~1,240 ms와 1,540·2,040·2,540 ms에 명령이 비워지며 regression OK가 나온다. 개별 정책의 비교 결과와 회귀 검사 자체의 성공을 구별한다.",
  "fix": "만료 조건을 80 ms 이상으로 바꾸면 정지 명령을 보낸 시각이 달라진다. 이 회전대는 촬영 후 정확히 80 ms까지 관측을 쓰고, 다음 제어 시각인 90 ms 후에 처음 보류한다. 독립 검증에서는 위 입력과 기준을 고정하고 결함을 하나씩 제거해 실패 원인을 나눈다.",
  "link": [
    "Python · 이진 구조체 형식",
    "https://docs.python.org/3/library/struct.html"
  ]
};
