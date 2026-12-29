window.BOOK[14] = {
  "title": "ROS 2",
  "intro": "발행자에서 구독자까지 데이터가 도달하는 조건을 확인하고, 가상 관절을 읽고 제어하는 순환 구조를 추적한다. Python 실험은 통신과 제어의 일부 규칙을 분리해 계산한다.",
  "refs": [
    ["ROS 2 Jazzy · CLI 실습 문서 원본", "https://github.com/ros2/ros2_documentation/tree/jazzy/source/Tutorials/Beginner-CLI-Tools"],
    [
      "ROS 2 Jazzy · 토픽",
      "https://docs.ros.org/en/jazzy/Tutorials/Beginner-CLI-Tools/Understanding-ROS2-Topics/Understanding-ROS2-Topics.html"
    ],
    [
      "ROS 2 · DDS 서비스 품질",
      "https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Quality-of-Service-Settings.html"
    ],
    [
      "ROS 2 · URDF로 만드는 로봇",
      "https://docs.ros.org/en/jazzy/Tutorials/Intermediate/URDF/Building-a-Visual-Robot-Model-with-URDF-from-Scratch.html"
    ],
    [
      "ROS 2 · tf2",
      "https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Tf2.html"
    ],
    [
      "ros2_control · RRBot",
      "https://control.ros.org/jazzy/doc/ros2_control_demos/example_1/doc/userdoc.html"
    ],
    [
      "ROS 2 · 기록과 재생",
      "https://docs.ros.org/en/jazzy/Tutorials/Beginner-CLI-Tools/Recording-And-Playing-Back-Data/Recording-And-Playing-Back-Data.html"
    ]
  ],
  "lessons": [
    {
      "topic": "ROS 2 노드와 토픽, 메시지 형식",
      "title": "ROS 2 노드가 관절각을 주고받는 방법",
      "goal": "관절각을 읽는 프로그램과 화면에 그리는 프로그램을 연결한다. 두 프로그램이 어떤 토픽에 어떤 형식으로 값을 주고받는지 확인하고, 한 번만 요청하거나 진행 상황을 받아야 할 때는 어떤 방식을 쓰는지 구분한다.",
      "theory": [
        [
          "계산을 역할별로 나누기",
          "카메라가 영상을 만들고 검출기가 물체를 찾으며 제어기가 목표를 계산한다. ROS 2는 각 계산 주체를 노드로 표현하므로 같은 프로세스에 여러 노드를 넣거나 다른 컴퓨터로 분리할 수 있다. 발행자는 토픽에 표본을 보내고 구독자는 해당 표본을 처리할 콜백을 등록한다."
        ],
        [
          "같은 이름으로 같은 데이터를 가리키는지 확인하기",
          "상대 토픽 이름은 노드의 네임스페이스에서 해석되며 절대 이름은 루트에서 시작한다. `ros2 topic list -t`로 최종 이름과 형식을 확인하고 `ros2 interface show`로 필드를 읽는다. 필드가 같은 실수라도 물리량과 단위가 다르면 수신자가 잘못 해석할 수 있다."
        ],
        [
          "상호작용에 맞는 방식",
          "영상처럼 연속해 흘러오는 관측은 토픽으로 보낸다. 짧은 질의와 응답이 한 쌍인 설정 조회는 서비스로 표현하고, 오래 걸리며 중간 피드백과 취소 요청이 필요한 이동 과제는 액션으로 표현한다. 인터페이스 설계 시 실패와 완료를 어떤 신호로 구별할지도 정한다."
        ]
      ],
      "example": "관절을 읽는 노드가 `/arm` 아래에서 `angle`로 값을 보내면 실제 토픽은 `/arm/angle`이다. `/base` 아래의 화면 표시 노드가 `angle`을 구독하면 `/base/angle`을 기다리므로 값이 오지 않는다. 표시 노드의 구독 대상을 `/arm/angle`로 지정한 뒤 메시지 형식과 전달 조건을 확인한다.",
      "lab": {
        "title": "토픽 이름과 메시지 형식이 맞는 발행자와 구독자 찾기",
        "task": "재매핑과 QoS를 제외한 단순 모형이다. 후보마다 이름과 형식 중 어느 조건이 거짓인지 확인한다.",
        "code": `def resolve(ns, name):
    return name if name.startswith("/") else ns.rstrip("/")+"/"+name
pub = (resolve("/arm","angle"), "Float64")
subs = [("/base","angle","Float64"),
        ("/base","/arm/angle","Float32"),
        ("/arm","angle","Float64")]
for ns, name, kind in subs:
    key = resolve(ns, name)
    print(key, kind, key == pub[0], kind == pub[1])`,
        "output": `/base/angle Float64 False True
/arm/angle Float32 True False
/arm/angle Float64 True True`,
        "change": "첫 번째 구독 이름을 `/arm/angle`로 바꾸면 두 조건 모두 참이다. 이름을 절대 경로로 고정할 때 다른 로봇을 추가하면 어떤 일이 생길지 생각한다.",
        "debug": "절대 이름에도 네임스페이스를 무조건 붙이면 `/base//arm/angle`이 생긴다. 슬래시로 시작하는 경우를 먼저 분기하고 각 노드가 해석한 이름을 함께 출력한다."
      },
      "quiz": [
        "로봇이 이동하는 동안 진행 상황을 받고 필요하면 중단을 요청하려 한다. ROS 2에서 어떤 통신 방식을 선택하면 좋을까?",
        [
          "액션",
          "파라미터 조회",
          "단일 응답 서비스",
          "읽기 전용 상태 토픽"
        ],
        0,
        "액션은 목표, 피드백, 결과와 취소 요청을 한 작업 단위로 다룬다. 실제 취소 처리 여부는 서버의 정책에 따른다."
      ],
      "challenge": [
        "로봇 두 대에 같은 명칭의 좌우 바퀴 노드가 있다. 양쪽을 한 화면에 표시하는 이름 규칙은?",
        "각 로봇에 `/r1`, `/r2` 네임스페이스를 지정하고 각 바퀴는 `left/state`, `right/state`를 발행한다. 화면은 네 개의 최종 이름을 구독한다. 메시지 안의 좌표계 이름도 따로 구분한다."
      ]
    },
    {
      "topic": "DDS와 QoS",
      "title": "같은 토픽에서도 전송 조건이 다르면 연결되지 않는 이유",
      "goal": "송신자는 전송 중 일부 손실을 허용하고 수신자는 재전송을 요구한다면 두 노드가 연결될까? DDS가 통신 상대를 찾는 과정과 전달 조건인 QoS를 살펴보고 수신이 밀릴 때 어떤 값이 남는지 계산한다.",
      "theory": [
        [
          "데이터를 찾는 과정",
          "DDS를 사용하는 ROS 2 구성에서 통신 계층은 참여자와 데이터의 송수신 끝점을 발견한다. 같은 통신 도메인에서 토픽 이름과 형식이 맞아도 각 끝점의 서비스 품질인 QoS가 호환되어야 한다. 발견 단계와 메시지 처리 단계를 나눠 조사하면 원인을 좁히기 쉽다."
        ],
        [
          "요청과 제공의 방향",
          "발행자는 자신이 제공하는 전달 수준을 알리고 구독자는 필요한 최소 수준을 요청한다. 신뢰성 정책만 보면 `RELIABLE`을 제공하는 쪽은 `BEST_EFFORT` 요청도 충족한다. 반대 방향은 연결되지 않는다. 내구성 등 다른 정책의 호환성은 별도로 확인한다."
        ],
        [
          "밀린 측정값 중 어떤 것이 남을까?",
          "`KEEP_LAST`는 한정한 깊이 안에서 최근 표본을 보관한다. 구독 콜백이 오래 걸리면 오래된 표본이 새 표본에 밀릴 수 있다. 신뢰성 정책이 전송을 보완하더라도 애플리케이션이 필요한 시각까지 데이터를 처리할 수 있는지는 측정해야 한다."
        ]
      ],
      "example": "50 Hz 센서가 0, 20, 40, 60, 80 ms에 측정한 값 다섯 개가 모두 도착했다. 수신 측이 그동안 읽지 않았고 가장 최근 세 개만 보관한다면 남은 시각은 40, 60, 80 ms다. 100 ms에 맨 앞의 값을 꺼내면 측정한 지 60 ms가 지났다. 남은 세 개 중 최신 값도 이미 20 ms 전의 관측이다.",
      "lab": {
        "title": "데이터가 오지 않는 원인이 연결 조건인지 대기열인지 구분하기",
        "task": "신뢰성 한 가지 정책의 조합 네 개를 비교하고, 연결 이후의 대기열을 별도로 계산한다.",
        "code": `from collections import deque
levels = ["BEST_EFFORT", "RELIABLE"]
for offered, pub in enumerate(levels):
    for requested, sub in enumerate(levels):
        print(pub, "->", sub, offered >= requested)
queue = deque(maxlen=3)
for stamp in range(0,100,20):
    queue.append(stamp)
print(list(queue), "oldest age", 100-queue[0])`,
        "output": `BEST_EFFORT -> BEST_EFFORT True
BEST_EFFORT -> RELIABLE False
RELIABLE -> BEST_EFFORT True
RELIABLE -> RELIABLE True
[40, 60, 80] oldest age 60`,
        "change": "한 개만 보관하도록 바꾸면 80 ms에 측정한 값만 남는다. 100 ms에 읽으면 측정한 지 20 ms밖에 되지 않았지만, 그만큼 앞선 측정값이 더 많이 사라졌다는 점도 확인한다.",
        "debug": "비교 방향을 `<=`로 바꾸면 낮은 전달 수준의 발행자가 높은 수준 요청을 만족한다고 계산한다. 협상은 제공이 요청 이상이어야 한다는 규칙을 복원한다."
      },
      "quiz": [
        "발행자는 BEST_EFFORT로 보내는데 구독자는 RELIABLE을 요구해 연결되지 않는다. 보내는 쪽을 그대로 두고 신뢰성 조건을 맞추는 방법은?",
        [
          "대기열을 무한대로 늘린다",
          "발행 주기를 줄인다",
          "구독자도 BEST_EFFORT를 요청한다",
          "구독자 이름만 바꾼다"
        ],
        2,
        "신뢰성 정책에서 구독자가 발행자보다 높은 수준을 요구하고 있다. 깊이와 주기는 이 호환 조건을 바꾸지 않는다."
      ],
      "challenge": [
        "구독자가 30 ms마다 한 번만 처리하고 발행 주기는 10 ms다. 장시간 표본 전부를 처리하려면 깊이를 늘리면 충분할까?",
        "매 30 ms마다 세 개가 오고 한 개를 소비하므로 대기량은 두 개씩 증가한다. 처리량을 높이거나 발행률을 줄인다. 최신 값만 필요하다면 어느 데이터를 버릴지, 측정 후 언제까지 쓸 수 있는지 정한다."
      ]
    },
    {
      "topic": "URDF와 관절 트리",
      "title": "URDF에 로봇 팔의 구조와 관절축을 표현하는 법",
      "goal": "팔꿈치 관절이 어깨에서 얼마나 떨어져 있고 어느 축을 중심으로 도는지 로봇 모델에 적는다. 링크를 연결한 순서에 따라 각 관절의 위치를 계산하고 움직일 때 달라지는 값은 따로 구분한다.",
      "theory": [
        [
          "링크와 관절의 역할",
          "URDF는 로봇을 강체인 링크와 링크 사이의 상대 운동을 정의하는 관절로 기술한다. 링크에는 렌더링 모양, 충돌 형상, 질량과 관성 정보를 따로 기술할 수 있다. 모양을 보기 좋게 그린 모델도 질량 중심이 틀리면 물리 실험에서 다른 반응을 보인다."
        ],
        [
          "배치와 운동의 분리",
          "관절의 `origin`은 부모 링크 기준의 영점 배치를, `axis`는 관절 좌표계에서 움직이는 축을 나타낸다. 회전형은 각도, 직동형은 길이가 변하며 고정형은 값이 변하지 않는다. 시각 형상의 원점만 옮기면 링크의 기준 좌표는 그대로 남는다."
        ],
        [
          "연결을 검증하는 순서",
          "기본 URDF 트리에는 부모가 없는 루트 링크가 하나 있고 다른 링크에는 부모가 하나씩 존재한다. 모든 링크 이름이 선언됐는지 검사한 후 루트에서 자식으로 내려가며 빠진 링크와 순환을 찾는다. 움직이는 관절의 값은 별도의 상태 메시지로 제공한다."
        ]
      ],
      "example": "`base`에서 `arm`까지 +x로 0.30 m, `arm`에서 `tip`까지 +x로 0.20 m라고 하자. 회전이 없으면 `tip`은 (0.50, 0) m에 있다. `arm`이 자기 원점에서 90° 돌아가면 뒤의 0.20 m는 이제 +y를 향한다. 따라서 끝점은 (0.30, 0.20) m다. 자식 링크의 위치는 부모 링크의 방향을 따라 바뀐다.",
      "lab": {
        "title": "URDF 파일에서 두 연결부의 길이를 읽어 팔 끝의 위치 구하기",
        "task": "고정형과 x축 이동만 포함한 모델을 파싱한다. 자식 이름이 중복되거나 연결이 끊어지면 검사를 통과할 수 없다.",
        "code": `import xml.etree.ElementTree as ET
xml = """<robot name="arm">
<link name="base"/><link name="arm"/><link name="tip"/>
<joint name="j1" type="fixed"><parent link="base"/>
<child link="arm"/><origin xyz=".30 0 0"/></joint>
<joint name="j2" type="fixed"><parent link="arm"/>
<child link="tip"/><origin xyz=".20 0 0"/></joint>
</robot>"""
r = ET.fromstring(xml)
links = {e.get("name") for e in r.findall("link")}
assert len(links) == len(r.findall("link")) and None not in links
parent = {}
for j in r.findall("joint"):
    assert j.get("type") == "fixed"
    p = j.find("parent").get("link")
    c = j.find("child").get("link")
    assert p in links and c in links and c not in parent
    origin = j.find("origin")
    dx,dy,dz = map(float,origin.get("xyz").split())
    assert dy == dz == 0 and not any(map(float,origin.get("rpy","0 0 0").split()))
    parent[c] = (p,dx)
root, = links - parent.keys()
x = {root: 0.0}
for _ in links:
    for c, (p, dx) in parent.items():
        if p in x:
            x[c] = x[p] + dx
assert x.keys() == links
print(root, x["arm"], x["tip"])`,
        "output": `base 0.3 0.5`,
        "change": "둘째 관절의 부모를 `base`로 바꾸면 tip의 위치가 0.20 m로 바뀐다. 서술 순서가 아닌 연결 관계가 결과를 결정한다.",
        "debug": "둘째 관절의 자식을 `arm`으로 바꾸면 부모 중복 검사가 실패한다. 두 관절이 같은 자식을 가리키는지 확인하고 마지막 자식을 `tip`으로 복구한다."
      },
      "quiz": [
        "관절이 회전하는 중심은 정확하지만 화면에 그린 링크만 오른쪽으로 3 cm 어긋났다. 로봇 모델에서 무엇부터 조정해야 할까?",
        [
          "관절 축",
          "링크 질량",
          "부모 이름",
          "시각 형상의 원점"
        ],
        3,
        "시각 형상의 배치를 조정하면 관절의 기하와 다른 자식 링크의 위치를 유지할 수 있다."
      ],
      "challenge": [
        "첫 관절 배치에 +90° 회전을 넣으면 현재 위치 계산의 어떤 가정이 깨지는가?",
        "부모와 자식의 x축이 평행하다는 가정이 깨진다. 두 번째 이동 벡터 (0.20, 0)을 기준축으로 회전한 뒤 합하면 끝점은 (0.30, 0.20) m가 된다."
      ]
    },
    {
      "topic": "tf2와 관측 시각",
      "title": "tf2로 사진을 찍은 순간의 로봇 위치 찾기",
      "goal": "이동 로봇이 사진을 전송하는 동안에도 차체는 움직인다. ROS 2에서 좌표 변환을 보관하는 tf2를 이용해 촬영 시각의 자세를 찾고, 물체가 지도에서 어디에 있었는지 구한다.",
      "theory": [
        [
          "좌표 변환을 시간과 함께 저장하기",
          "로봇 베이스와 카메라 사이의 장착 위치는 고정일 수 있지만 움직이는 베이스와 지도 사이의 관계는 매 순간 달라진다. tf2는 좌표계 사이의 변환을 시간 이력과 함께 보관한다. 원본 좌표계, 목표 좌표계, 관측 시각이 조회에 필요한 핵심 정보다."
        ],
        [
          "측정과 변환을 짝짓기",
          "메시지의 `header.frame_id`와 `header.stamp`를 읽어 해당 시각의 변환을 요청한다. 두 표본 사이에서 등속 직선 운동을 가정하면 시각의 비율로 위치를 보간할 수 있다. 3차원 자세는 회전 표현을 고려해야 하므로 각 축의 각도를 무조건 선형 보간하지 않는다."
        ],
        [
          "조회 실패를 해석하기",
          "관측이 버퍼의 시작보다 오래됐다면 필요한 이력이 이미 사라졌을 수 있다. 반대로 최신 변환보다 관측이 앞서면 다음 표본이 도착할 시간을 고려한다. 시스템 시계와 시뮬레이션 시계의 혼용, 잘못된 프레임 이름, 연결이 끊긴 트리도 구분해서 확인한다."
        ]
      ],
      "example": "차체가 100 ms에 0.10 m, 200 ms에 0.30 m 지점에 있었다. 등속으로 직진했다면 촬영 시각인 125 ms에는 두 지점 사이의 25%인 0.15 m에 있다. 카메라가 차체 원점에서 전방 0.40 m에 본 물체는 지도상 0.55 m 지점에 있다. 200 ms의 차체 위치를 대신 쓰면 0.70 m가 되어 물체를 15 cm 더 멀리 잡는다.",
      "lab": {
        "title": "로봇 위치를 기록한 시간 범위에서만 좌표 변환하기",
        "task": "이동과 관측을 한 축으로 제한한다. 버퍼 양쪽 밖의 시각과 경계 시각에 대한 반환값도 비교한다.",
        "code": `from bisect import bisect_left
times, pos = [100,200,300], [.1,.3,.4]
assert len(times) == len(pos) and len(times) > 0
assert all(t1 < t2 for t1,t2 in zip(times,times[1:]))
def lookup(t):
    if not times[0] <= t <= times[-1]:
        return None
    j = bisect_left(times,t)
    if times[j] == t:
        return pos[j]
    w = (t-times[j-1])/(times[j]-times[j-1])
    return pos[j-1]*(1-w) + pos[j]*w
for t in [80,125,300,320]:
    x = lookup(t)
    print(t, "no history" if x is None else round(x+.40,3))`,
        "output": `80 no history
125 0.55
300 0.8
320 no history`,
        "change": "관측을 250 ms로 바꾸면 위치 0.35 m에 0.40 m를 더해 0.75 m가 된다. 앞 구간과 뒤 구간에서 이동 속도가 다르다는 점에 주목한다.",
        "debug": "125 ms에 `pos[-1]`을 쓰면 물체 위치가 0.80 m로 나타난다. 0.25 m의 차이는 카메라 보정값을 바꿀 일이 아니라 조회 시각을 바로잡을 단서다."
      },
      "quiz": [
        "움직이는 로봇이 50 ms 전에 찍은 영상을 이제 처리한다. 물체를 지도 좌표로 옮길 때 로봇의 어느 시점 자세를 써야 할까?",
        [
          "현재 처리 시각",
          "영상 관측 시각",
          "가장 오래된 변환 시각",
          "다음 제어 주기"
        ],
        1,
        "고정된 물체라도 이동한 베이스에 대한 상대 위치가 달라진다. 관측과 같은 시각의 관계를 적용해야 한다."
      ],
      "challenge": [
        "각도 표본이 179°와 −179°일 때 중간 시각을 0°로 추정하면 왜 위험한가?",
        "연속 회전에서 최단 회전은 +2°이므로 중간은 ±180° 근처다. 평면에서는 각도 차이를 먼저 감고, 3차원에서는 적절한 회전 보간을 사용한다."
      ]
    },
    {
      "topic": "ros2_control의 제어 주기",
      "title": "ros2_control에서 한 주기 동안 관절을 제어하는 순서",
      "goal": "로봇이 읽은 현재 각도는 어떤 과정을 거쳐 모터에 보낼 명령이 될까? 상태를 읽고, 제어기가 새 명령을 계산하고, 장치에 쓰는 과정을 한 주기씩 따라간다.",
      "theory": [
        [
          "하드웨어를 인터페이스로 표현하기",
          "제어기는 `joint1/position`처럼 이름 붙은 상태 인터페이스에서 값을 읽고 명령 인터페이스에 목표를 쓴다. 하드웨어 구성 요소는 장비의 고유 프로토콜과 공통 인터페이스 사이를 연결한다. 같은 이름이라도 위치와 속도 명령은 단위와 동작이 다르므로 계약을 명시한다."
        ],
        [
          "한 주기의 세 단계",
          "동기식 제어 주기에서 하드웨어가 센서 값을 읽어 상태를 갱신하면 활성 제어기가 오차를 계산하고 출력 명령을 만든다. 이어 하드웨어가 명령을 전달한다. 이 세 단계의 시간과 변동 폭을 각각 측정하면 명령이 늦어진 원인이 계산인지 통신인지 구별할 수 있다."
        ],
        [
          "모의 장치와 실제 장치의 간격",
          "아래 모의 장치는 명령 속도를 다음 표본까지 즉시 유지한다고 가정한다. 실제 관절에는 속도 응답 지연과 마찰, 센서 잡음이 있으므로 같은 명령을 주더라도 응답이 다르다. 제어기를 바꾸기 전에 관측된 상태, 쓴 명령, 구간 길이를 같은 주기 번호로 기록한다."
        ]
      ],
      "example": "첫 주기에 0 rad을 읽었고 목표는 1 rad이다. 비례 이득이 4 s⁻¹이면 속도 명령은 4 rad/s이지만 상한이 2 rad/s라서 장치에는 2 rad/s를 쓴다. 모의 관절이 그 속도로 100 ms 움직이면 다음에 읽을 각도는 0.2 rad이다. 이제 오차는 0.8 rad로 줄고 제어기는 이 값으로 다음 명령을 계산한다.",
      "lab": {
        "title": "관절 위치를 읽고 다음 속도를 정하는 과정 따라가기",
        "task": "매 주기 시작 위치와 전달 속도를 인쇄하고 언제 속도 상한을 벗어나 비례 제어로 돌아오는지 찾는다.",
        "code": `dt, target, gain = .1, 1., 4.
def read(q):
    return q
def update(measured):
    return max(-2., min(2., gain*(target-measured)))
def write(q, velocity):
    return q + dt*velocity
q = 0.
for tick in range(6):
    measured = read(q)
    cmd = update(measured)
    q = write(q,cmd)
    print(tick, f"start={measured:.3f} cmd={cmd:.3f} end={q:.3f}")`,
        "output": `0 start=0.000 cmd=2.000 end=0.200
1 start=0.200 cmd=2.000 end=0.400
2 start=0.400 cmd=2.000 end=0.600
3 start=0.600 cmd=1.600 end=0.760
4 start=0.760 cmd=0.960 end=0.856
5 start=0.856 cmd=0.576 end=0.914`,
        "change": "이득을 1로 내리면 첫 명령부터 1 rad/s이고 여섯 번 갱신한 위치는 약 0.469 rad다. 속도 제한 구간이 사라진다.",
        "debug": "`read(q)` 대신 루프에서 매번 0을 읽도록 바꾸면 목표를 지나도 속도 명령이 줄지 않는다. 읽은 값과 직전 종료 위치를 대조하고 상태 갱신을 복구한다."
      },
      "quiz": [
        "현재 각도가 0.4 rad이다. 관절이 즉시 목표 속도 1.5 rad/s로 움직여 20 ms 동안 유지했다면 다음 측정 각도는 얼마일까?",
        [
          "0.43 rad",
          "0.70 rad",
          "1.90 rad",
          "0.03 rad"
        ],
        0,
        "각 변위는 1.5×0.020 = 0.03 rad다. 시작각에 더해야 다음 위치가 된다."
      ],
      "challenge": [
        "읽기 0.4 ms, 갱신 0.2 ms, 쓰기 0.3 ms인 동기 작업에서 1 kHz를 맞추려 한다. 추가 지연이 0.2 ms라면?",
        "세 단계와 추가 지연의 합은 1.1 ms다. 1 ms 마감보다 0.1 ms 늦는다. 각 단계의 최댓값과 함께 관측된 전체 주기 분포를 기록한다."
      ]
    },
    {
      "topic": "rosbag2와 재생 검증",
      "title": "rosbag2로 기록한 동작을 재생하고 속도 계산하기",
      "goal": "관절의 목표값과 측정값을 함께 저장해 같은 동작을 반복해서 살펴본다. 기록을 두 배속으로 재생해도 원래 로봇의 속도를 구하려면 어느 시각을 써야 하는지 계산으로 확인한다.",
      "theory": [
        [
          "재현을 위해 보관할 데이터",
          "rosbag2는 토픽 메시지를 기록해 다시 발행할 수 있다. 관절 상태만 남기면 동작의 원인이 된 목표 명령을 알기 어렵다. 목표, 상태, 필요한 좌표 변환과 함께 모델 버전, 제어기 파라미터, 실행 조건을 보존하면 한 번의 실패를 반복해서 살펴볼 수 있다."
        ],
        [
          "시간축을 두 개로 나누기",
          "센서가 붙인 원본 시각과 기록기가 받은 시각 사이에는 처리와 전송 지연이 들어간다. 공통 시계를 가정할 수 있을 때 두 값의 차이는 구간 지연을 조사하는 단서다. 재생 배속은 발행 간격을 바꾸므로 그때의 벽시계로 과거 로봇의 속도를 추정하면 결과가 달라진다."
        ],
        [
          "저장한 관측으로 새 제어기를 시험할 때",
          "저장한 관절각을 두 제어기에 똑같이 넣으면 같은 상황에서 두 제어기가 어떤 명령을 내리는지 비교할 수 있다. 하지만 기록에 담긴 다음 각도는 당시 명령으로 움직인 결과다. 새 제어기가 목표에 더 빨리 도달하는지 알려면 새 명령으로 다음 각도를 계산하는 모의 관절을 연결해 다시 움직여 봐야 한다."
        ]
      ],
      "example": "기록된 관절각이 100 ms 동안 0.20 rad 증가했다면 평균 각속도는 2 rad/s다. 같은 표본을 2배속으로 읽어 50 ms 만에 처리하면 재생에 걸린 시간으로 계산한 각속도는 4 rad/s로 부풀려진다.",
      "lab": {
        "title": "재생 배속을 바꿔도 원래 속도가 나오는지 확인하기",
        "task": "원본 시각, 기록 시각, 위치로 구성한 합성 로그를 읽는다. 배속을 바꿔 두 종류의 속도 추정치를 비교한다.",
        "code": `rows = [(0,10,0.), (50,66,.08), (100,110,.20)]
a, b = rows[0], rows[-1]
def velocity(delta_ms):
    if delta_ms <= 0:
        raise ValueError("nonpositive elapsed time")
    return (b[2]-a[2])*1000/delta_ms
print("delay ms", [r-s for s,r,p in rows])
for rate in [1,2,4]:
    original = velocity(b[0]-a[0])
    replay = velocity((b[1]-a[1])/rate)
    print(rate, original, replay)`,
        "output": `delay ms [10, 16, 10]
1 2.0 2.0
2 2.0 4.0
4 2.0 8.0`,
        "change": "마지막 기록 시각을 130 ms로 바꿔 원본 기반 속도는 2 rad/s이고 1배속의 재생 시간 기반 값은 약 1.67 rad/s인지 확인한다.",
        "debug": "첫 표본과 끝 표본의 원본 시각을 같게 만들면 경과 시간이 0이라서 계산을 거부한다. 실제 로그에서는 인접 표본도 모두 검사해 중복이나 시계 재설정 구간을 따로 표시한다."
      },
      "quiz": [
        "기록된 센서 값만 새 제어기에 다시 입력했다. 새 명령으로 로봇을 직접 움직이지 않고도 어떤 차이를 비교할 수 있을까?",
        [
          "새 제어기로 실제 팔이 움직인 경로",
          "새 명령에 따른 마찰 변화",
          "같은 관측에서 두 제어기가 낸 명령 차이",
          "새 제어기의 폐루프 안정성"
        ],
        2,
        "재생 중 입력 이력은 과거 기록으로 고정돼 있다. 새 출력이 다음 관측에 반영되기 전까지는 두 방식의 명령을 비교할 수 있다."
      ],
      "challenge": [
        "지연값이 음수로 계산됐다. 어떤 순서로 조사할까?",
        "원본과 기록 시각의 단위와 기준 시계, 시뮬레이션 시간 사용 여부를 먼저 확인한다. 그다음 표본 식별자로 짝을 맞추고, 동기화 오차를 추정한 뒤 지연 분포를 다시 계산한다."
      ]
    }
  ]
};

window.BOOK[14].lessons.push({
  "topic": "액션 취소와 최종 결과 추적",
  "title": "ROS 2 액션에서 취소 요청과 작업 종료 구별하기",
  "goal": "여러 촬영 작업이 동시에 진행될 때 중단 버튼을 눌러도 이미 찍은 영상의 저장은 계속될 수 있다. 작업 번호별로 취소를 요청하고 수락하고 마친 시각을 구분한다.",
  "theory": [
    [
      "시간이 필요한 작업의 계약",
      "실험실의 가상 현미경에서 현재 배율을 한 번 읽는 요청은 짧은 서비스로 표현할 수 있다. 반면 표본 100장을 차례로 촬영하면 도중에 진행률을 보고 중단할 수 있어야 한다. ROS 2 액션은 작업 목표, 진행 피드백, 최종 결과를 분리하며 목표 식별자를 사용해 동시 요청을 구별한다."
    ],
    [
      "서버가 수락한 뒤에도 작업은 끝나지 않을 수 있다",
      "서버가 목표를 거절하면 실행할 목표가 생기지 않는다. 수락한 목표는 ACCEPTED에서 출발해 EXECUTING으로 진행한다. 클라이언트가 취소 요청을 보냈다는 기록만으로는 서버 상태가 바뀌지 않는다. 서버가 요청을 받아들여 해당 목표를 취소 처리 목록에 넣은 시점이 CANCELING이다."
    ],
    [
      "종료 전에 정리할 일",
      "촬영 도중 취소를 수락했다면 이미 받은 프레임의 기록을 마치고 부분 결과를 정리해야 할 수 있다. 정리가 끝나 취소가 확정되면 CANCELED가 된다. Jazzy의 상태 기계에서는 취소 처리 중에도 성공이나 오류로 끝날 수 있다. 작업자 화면은 서버의 최종 결과와 목표 번호를 대조한 뒤 완료 표시를 결정한다."
    ],
    [
      "빠진 기록을 처리하는 법",
      "같은 초에 목표가 여러 개 들어오면 한 개의 전역 상태만으로 순서를 판정할 수 없다. 아래 모형은 모든 서버 전이가 순서대로 기록됐다고 가정하고 식별자별 상태를 갱신한다. 실제 상태 토픽은 일부 단계를 건너뛰어 보일 수 있으므로 누락이 의심되면 결과 서비스와 서버 로그를 확인한다."
    ]
  ],
  "example": "촬영 A에 대해 120 ms에 취소를 요청하고 135 ms에 서버가 수락했다. 150 ms에 촬영 B의 성공 메시지가 와도 A의 최종 상태는 아직 모른다. A가 181 ms에 취소 완료를 알리면 수락에 15 ms, 정리에 46 ms가 걸린 셈이다. 사용자가 중단을 누른 뒤 실제 완료까지는 61 ms다.",
  "lab": {
    "title": "촬영 작업 두 건의 진행 상황을 번호별로 구별하기",
    "task": "A는 취소 처리 중이고 B는 이미 끝났다. 정상 전이와 종료 후의 잘못된 이벤트를 나눠 기록하고 마지막 상태를 검사한다.",
    "code": `edges = {
    "NEW":{"accept":"ACCEPTED"},
    "ACCEPTED":{"start":"EXECUTING","accept_cancel":"CANCELING"},
    "EXECUTING":{"accept_cancel":"CANCELING","ok":"SUCCEEDED","error":"ABORTED"},
    "CANCELING":{"cleanup":"CANCELED","ok":"SUCCEEDED","error":"ABORTED"}
}
events = [("A","accept"),("A","start"),("B","accept"),
          ("A","accept_cancel"),("B","start"),("B","ok"),
          ("A","cleanup"),("B","accept_cancel")]
states, errors = {}, []
for name,event in events:
    old = states.get(name,"NEW")
    new = edges.get(old,{}).get(event)
    if new is None:
        errors.append((name,old,event))
        continue
    states[name] = new
    print(name, old, "->", new)
print("invalid", errors)
assert states == {"A":"CANCELED","B":"SUCCEEDED"}
assert len(errors) == 1`,
    "output": `A NEW -> ACCEPTED
A ACCEPTED -> EXECUTING
B NEW -> ACCEPTED
A EXECUTING -> CANCELING
B ACCEPTED -> EXECUTING
B EXECUTING -> SUCCEEDED
A CANCELING -> CANCELED
invalid [('B', 'SUCCEEDED', 'accept_cancel')]`,
    "change": "마지막 A의 cleanup을 error로 바꾸고 기대 상태도 ABORTED로 수정한다. 취소 수락 이력은 유지되지만 최종 결과는 다르다는 점을 확인한다.",
    "debug": "A에서 accept_cancel을 삭제하면 EXECUTING에서 cleanup으로 바로 넘어갈 수 없어 검사에 실패한다. 취소 수락 기록이 누락됐는지 먼저 확인하고 실제 이벤트 순서를 복원한다."
  },
  "quiz": [
    "목표 A가 서버의 취소 응답에서 ‘취소 처리 대상’ 목록에 들어 있다. 지금 확실히 말할 수 있는 것은?",
    [
      "이미 모든 정리가 끝났다",
      "서버가 A의 취소 요청을 수락했다",
      "A는 앞으로 반드시 CANCELED로 끝난다",
      "같은 서버의 다른 목표도 취소됐다"
    ],
    1,
    "취소 대상 목록은 취소 처리를 시작한 목표를 가리킨다. 최종 상태는 별도 결과를 읽어야 한다."
  ],
  "challenge": [
    "결과 도착 전에 클라이언트의 대기 시간이 끝났다. 같은 촬영 작업을 즉시 재전송해도 될까?",
    "클라이언트의 시간 초과만으로 서버 실행이 끝났다고 단정할 수 없다. 기존 목표 식별자로 결과와 상태를 먼저 확인하고 작업 단위의 중복 실행을 구별할 키를 둔다."
  ]
}, {
  "topic": "콜백 그룹과 서비스 교착 진단",
  "title": "서비스 응답이 도착해도 콜백이 실행되지 않는 이유",
  "goal": "타이머가 서비스 결과를 기다리는 동안 정작 결과를 처리할 함수가 실행되지 못할 수 있다. 실행 스레드와 콜백 그룹이 각각 어떤 일을 막고 있는지 추적하고 교착을 푸는 방법을 배운다.",
  "theory": [
    [
      "도착한 메시지와 실행된 콜백",
      "ROS 2의 실행기인 Executor는 타이머 만료, 메시지 도착, 서비스 응답처럼 처리할 일이 생기면 해당 콜백을 실행한다. 메시지가 도착했더라도 실행에 쓸 스레드가 없거나 같은 그룹에서 다른 콜백이 실행 중이면 대기할 수 있다. 응답 수신 시각과 결과 처리 시각을 따로 기록해야 하는 이유다."
    ],
    [
      "서로가 끝나길 기다리는 구조",
      "상호 배제 그룹은 한 번에 한 콜백만 실행하도록 제한한다. 같은 그룹에 있는 타이머가 동기식 요청을 보내고 응답 처리 완료를 기다린다고 하자. 응답을 완료할 콜백도 이 그룹에 진입해야 한다. 기다리는 타이머가 그룹을 놓지 않고 완료 콜백은 그룹을 얻지 못하면 순환 대기가 된다."
    ],
    [
      "스레드와 그룹을 분리해 생각하기",
      "스레드를 두 개로 늘려도 같은 상호 배제 그룹은 동시에 실행되지 않는다. 서로 다른 그룹에 두더라도 스레드 하나가 대기로 점유되면 응답을 처리할 실행자가 없다. 재진입 허용 그룹은 병행 가능성을 열지만 동일한 데이터에 대한 동시 쓰기를 별도로 관리해야 한다."
    ],
    [
      "기다리지 않고 상태를 넘긴다",
      "비동기 요청을 보낸 타이머가 바로 반환하고, 결과가 준비됐을 때 다음 작업을 시작한다. 처리 중인 요청이 있으면 새 요청을 미루는 규칙도 둔다. 아래 실험은 외부 서버가 정상 응답하고 다른 작업은 없다고 가정한다. 실제 시스템에서는 시간 초과, 서버 실패와 재시도도 별도로 설계한다."
    ]
  ],
  "example": "타이머가 0 ms에 요청하고 곧바로 반환하면 3 ms에 도착한 응답을 같은 그룹에서 처리할 수 있다. 처리에 1 ms가 걸리면 4 ms에 결과가 나온다. 타이머가 같은 그룹을 차지한 채 결과를 기다린다면 응답이 도착해도 처리 함수는 시작하지 못한다. 이때 스레드를 하나 더 만들어도 그룹은 여전히 잠겨 있다.",
  "lab": {
    "title": "스레드와 콜백 그룹 중 어느 쪽이 응답 처리를 막는지 찾기",
    "task": "응답이 도착한 순간의 자원 상태를 모형화한다. 각 경우에 스레드와 그룹 중 무엇이 완료 콜백을 막는지 출력한다.",
    "code": `def trace(workers, same_group, blocking):
    busy = int(blocking)
    held = {"timer"} if blocking else set()
    group = "timer" if same_group else "response"
    blocked = []
    if workers <= busy:
        blocked.append("worker")
    if group in held:
        blocked.append("group")
    if blocked:
        return "+".join(blocked)
    arrival, service = 3, 1
    return f"done@{arrival+service}ms"

for n in (1,2):
    for same in (True,False):
        print(n,same,trace(n,same,True))
print("async",trace(1,True,False))
assert trace(2,True,True) == "group"
assert trace(1,False,True) == "worker"
assert trace(1,True,False) == "done@4ms"`,
    "output": `1 True worker+group
1 False worker
2 True group
2 False done@4ms
async done@4ms`,
    "change": "스레드 수 4를 반복문에 추가한다. 대기 중인 타이머와 응답이 같은 상호 배제 그룹이라면 스레드를 더 늘려도 group이 남는다.",
    "debug": "그룹 점유 검사를 지우면 두 스레드에서 모든 동기 요청이 끝난다고 잘못 예측한다. 첫 번째 assert가 실패하는 조건을 보고 그룹 검사를 복원한다."
  },
  "quiz": [
    "실행 스레드는 두 개지만 타이머와 응답 처리 함수는 같은 상호 배제 그룹에 있다. 타이머가 응답을 기다려 교착이 생겼다면 어떻게 풀 수 있을까?",
    [
      "타이머 주기만 짧게 바꾼다",
      "서비스 메시지의 길이를 줄인다",
      "같은 그룹에 스레드를 하나 더 둔다",
      "비동기 요청 후 타이머에서 반환한다"
    ],
    3,
    "타이머가 반환하면 점유한 실행 스레드와 그룹을 놓는다. 같은 그룹의 완료 콜백에도 실행 기회가 생긴다."
  ],
  "challenge": [
    "20 ms마다 요청을 보내지만 처리에는 80 ms가 걸린다. 동시 요청을 하나로 제한하려면?",
    "요청을 보낼 때 처리 중 표시와 요청 번호를 저장한다. 응답이나 시간 초과를 처리하기 전에는 새 요청을 보내지 않는다. 늦은 응답이 새 요청의 상태를 해제하지 않도록 요청 번호도 대조한다."
  ]
});
window.BOOK[14].refs.push(["ROS 2 설계 문서 · 액션의 목표 상태","https://design.ros2.org/articles/actions.html"],
  ["ROS 2 Jazzy · rcl_action 상태 전이 구현","https://github.com/ros2/rcl/blob/jazzy/rcl_action/src/rcl_action/goal_state_machine.c"],
  ["ROS 2 Jazzy · 콜백 그룹과 교착 방지","https://github.com/ros2/ros2_documentation/blob/jazzy/source/How-To-Guides/Using-callback-groups.rst"]);
