window.FIELD[9] = {
  title:'가상 엔코더 모듈을 직접 빌드하고 매칭 확인하기',
  env:'스냅샷을 둘 수 있는 전용 Ubuntu 24.04 가상 머신 · Linux 6.8 계열 · Bash와 관리자 권한 · 빈 폴더. 일반 PC나 실제 로봇에서 모듈을 적재하지 않는다. 외부 모듈을 허용하지 않는 환경에서는 빌드와 modinfo까지만 수행한다.',
  aim:'같은 모듈을 두 번 사용하되 첫 번째에는 장치 이름을 다르게 준다. 플랫폼 버스의 이름 기반 매칭을 관찰하고 모듈 적재와 probe 성공을 구분한다. 예제는 가상 장치와 드라이버를 한 파일에 묶으며 실제 하드웨어 영역에 접근하지 않는다.',
  steps:[
    ['빌드 환경 확인','가상 머신의 빈 폴더에서 실행한다. 동작 중인 커널과 일치하는 빌드 헤더가 있는지 확인한다.',`sudo apt update
sudo apt install build-essential kmod "linux-headers-$(uname -r)"
uname -r
test -f "/lib/modules/$(uname -r)/build/Makefile" && echo headers-ok`],
    ['lab_pair.c','아래 내용을 현재 폴더의 lab_pair.c로 저장한다. 초기화는 드라이버 등록 후 장치를 추가하고 실패한 경우 등록을 되돌린다. 종료 시에는 장치를 먼저 제거한다.',`#include <linux/module.h>
#include <linux/platform_device.h>
#include <linux/err.h>

static bool match;
module_param(match, bool, 0444);
static struct platform_device *sample;

static int lab_probe(struct platform_device *pdev)
{
    dev_info(&pdev->dev, "book: probe OK\\n");
    return 0;
}

static struct platform_driver lab_driver = {
    .driver = { .name = "book-encoder" },
    .probe = lab_probe,
};

static int __init lab_start(void)
{
    const char *name = match ? "book-encoder" : "book-other";
    int ret = platform_driver_register(&lab_driver);

    if (ret)
        return ret;
    sample = platform_device_register_simple(name, PLATFORM_DEVID_NONE,
                                             NULL, 0);
    if (IS_ERR(sample)) {
        platform_driver_unregister(&lab_driver);
        return PTR_ERR(sample);
    }
    return 0;
}

static void __exit lab_stop(void)
{
    platform_device_unregister(sample);
    platform_driver_unregister(&lab_driver);
}

module_init(lab_start);
module_exit(lab_stop);
MODULE_LICENSE("GPL");
MODULE_DESCRIPTION("Textbook virtual platform pair");`],
    ['Kbuild와 모듈 생성','다음 명령으로 같은 폴더에 Kbuild를 만든다. 빌드한 모듈의 vermagic 첫 항목을 uname -r과 대조한다.',`printf 'obj-m := lab_pair.o\\n' > Kbuild
make -C "/lib/modules/$(uname -r)/build" M="$PWD" modules
modinfo -F vermagic ./lab_pair.ko`],
    ['조건 A · 이름 불일치','다른 실험에서 lab_pair를 로드한 상태라면 먼저 그 실험을 마친다. 각 명령이 성공하면 다음 명령으로 진행한다. 시험 후 모듈을 내려 장치와 드라이버를 함께 정리한다.',`sudo insmod ./lab_pair.ko match=0
lsmod | grep '^lab_pair '
p=/sys/bus/platform/devices/book-other
test -d "$p" && test ! -L "$p/driver" && echo registered-unbound
sudo rmmod lab_pair`],
    ['조건 B · 이름 일치','드라이버 이름과 장치 이름을 같게 설정한다. 현재 연결은 driver 링크로, 초기화 이력은 커널 로그로 확인한다.',`sudo insmod ./lab_pair.ko match=1
readlink -f /sys/bus/platform/devices/book-encoder/driver
sudo dmesg | grep 'book: probe OK' | tail -n 1
sudo rmmod lab_pair
test ! -d /sys/module/lab_pair && echo unloaded`]
  ],
  verify:'A는 lsmod에 lab_pair가 보이고 registered-unbound가 출력된다. B의 링크는 /sys/bus/platform/drivers/book-encoder를 가리키고 로그에는 book: probe OK가 남는다. 마지막에 unloaded가 나타난다. 이 예제는 별도 문자 장치를 등록하지 않으므로 /dev 파일을 요구하지 않는다.',
  fix:'빌드 경로가 없으면 VM의 실행 커널과 헤더 패키지 버전을 맞춘다. 서명이나 정책으로 적재가 거부되면 정책은 유지하고 두 조건의 예상 상태를 표로 작성한다. 중간에 멈췄다면 이 실습에서 적재한 lab_pair만 sudo rmmod lab_pair로 정리한다. 외부 모듈 적재 이력은 VM을 재부팅할 때까지 커널 상태에 남을 수 있다.',
  link:['Linux · 플랫폼 장치와 드라이버','https://docs.kernel.org/6.8/driver-api/driver-model/platform.html']
};

window.FIELD[10] = {
  title:'cyclictest로 기상 지연 기록하기',
  env:'전용 Ubuntu 24.04 가상 머신 · Bash · rt-tests와 stress-ng · 관리자 권한. 다른 업무가 없는 VM에 vCPU 1개를 배정한다. 모든 측정에 동일한 VM을 사용한다.',
  aim:'1ms 간격으로 스레드 한 개를 깨운다. 주변 부하가 적을 때와 CPU 작업 한 개를 함께 돌릴 때의 지연을 측정한다. 두 조건에서 같은 커널을 사용하므로 이 결과로 RT 커널의 효과를 단정할 수 없다.',
  steps:[
    ['조건 기록','게스트 터미널에서 빈 측정 폴더를 열고 아래 명령을 실행한다. 커널 설정 파일이 제공되면 선점 관련 옵션도 기록한다.',`sudo apt update
sudo apt install rt-tests stress-ng
uname -r
nproc
dpkg-query -W rt-tests stress-ng
if test -r "/boot/config-$(uname -r)"; then
    grep '^CONFIG_PREEMPT' "/boot/config-$(uname -r)"
fi`],
    ['주변 부하가 적은 조건','한 번에 스레드 한 개로 5000회만 측정한다. 대기 간격은 1000µs이고 우선순위는 40이다. 표준 출력을 현재 폴더의 idle.txt에 보존한다.',`sudo timeout -s INT 12s cyclictest -q -t1 -p40 -i1000 -l5000 | tee idle.txt`],
    ['CPU 부하 조건','부하 발생기는 일반 사용자로 8초 동안만 실행한다. 먼저 관리자 인증을 마쳐 인증 지연이 측정 시간을 잠식하지 않게 한다. 부하 프로세스가 끝날 때까지 기다린다.',`sudo -v
stress-ng --cpu 1 --timeout 8s --metrics-brief &
load_pid=$!
sleep 1
sudo timeout -s INT 12s cyclictest -q -t1 -p40 -i1000 -l5000 | tee loaded.txt
wait "$load_pid"`],
    ['비교표 읽기','두 행의 C는 완료 횟수다. 같은 횟수를 얻은 실행끼리 Min, Avg, Max를 µs 단위로 비교한다. 새 폴더를 이용해 순서를 바꾸어 한 번 더 반복한다.',`grep -H 'Max:' idle.txt loaded.txt`]
  ],
  verify:'각 행에서 C가 5000인지, Min ≤ Avg ≤ Max인지 확인한다. VM과 호스트 스케줄러 상태에 따라 부하를 준 쪽의 최댓값이 더 작을 수도 있다. 여러 번 반복한 수치와 실행 환경을 함께 보존한다.',
  fix:'스케줄링 권한이 거부되면 관리자 권한이 있는 전용 VM인지 확인한다. 제한된 컨테이너에서 권한을 확대하지 않는다. 완료 횟수가 부족하거나 부하가 먼저 끝났다면 해당 쌍은 제외하고 VM과 호스트의 다른 작업을 확인한다.',
  link:['Ubuntu 24.04 · cyclictest 옵션','https://manpages.ubuntu.com/manpages/noble/man8/cyclictest.8.html']
};

window.FIELD[11] = {
  title:'vcan에서 실제 소켓 필터 검증하기',
  env:'전용 Ubuntu 24.04 가상 머신 · Python 3.12 · Bash · 관리자 권한 · CAN_RAW와 vcan을 지원하는 배포판 커널. 실물 CAN 장비는 연결하지 않는다.',
  aim:'가상 인터페이스에 두 소켓을 연다. 송신기는 이웃한 두 식별자를 번갈아 보내고 수신기는 표준 데이터 프레임 0x120만 받는다. 실제 송수신은 VM 안에서만 일어난다.',
  steps:[
    ['가상 인터페이스 추가','아래 마지막 명령이 새 인터페이스를 만드는 데 성공한 경우에만 계속한다. 동일한 이름이 이미 있다면 다른 실습과 충돌하므로 새 VM에서 진행한다.',`sudo apt update
sudo apt install python3 iproute2 kmod
sudo modprobe vcan
sudo modprobe can_raw
sudo ip link add dev bookcan0 type vcan`],
    ['링크 활성화','이 예에서 새로 만든 bookcan0만 올린다. vcan에는 실제 선로 속도 설정이 필요하지 않다.',`sudo ip link set dev bookcan0 up
ip -details link show dev bookcan0`],
    ['filter_demo.py','현재 폴더에 filter_demo.py로 저장한다. =IB3x8s는 리눅스 Classical CAN의 ID 4바이트, 길이 1바이트, 예약 공간 3바이트, 데이터 8바이트를 표현한다. 소켓 두 개를 사용해 로컬 루프백 프레임을 수신한다.',`import socket as so
import struct

fmt = "=IB3x8s"
assert struct.calcsize(fmt) == 16
mask = so.CAN_EFF_FLAG | so.CAN_RTR_FLAG | so.CAN_SFF_MASK
args = so.AF_CAN, so.SOCK_RAW, so.CAN_RAW
with so.socket(*args) as rx, so.socket(*args) as tx:
    rx.setsockopt(so.SOL_CAN_RAW, so.CAN_RAW_FILTER,
                  struct.pack("=II", 0x120, mask))
    rx.bind(("bookcan0",))
    tx.bind(("bookcan0",))
    rx.settimeout(0.5)
    for number, ident in enumerate([0x121, 0x120, 0x121, 0x120]):
        frame = struct.pack(fmt, ident, 1, bytes([number]))
        tx.send(frame)
    received = []
    while True:
        try:
            frame = rx.recv(16)
        except so.timeout:
            break
        ident, size, data = struct.unpack(fmt, frame)
        received.append((hex(ident), data[:size].hex()))
    print(received)
    assert received == [("0x120", "01"), ("0x120", "03")]`],
    ['실행 후 정리','일반 사용자로 실행하고 결과를 확인한다. 마지막 명령으로 이 실습이 생성한 가상 링크만 정리한다. 실행 오류가 있어도 생성한 링크는 정리한다.',`python3 filter_demo.py
sudo ip link delete dev bookcan0`]
  ],
  verify:'0x120의 본문 01과 03이 순서대로 나온다. 비교 실험으로 필터와 마지막 단언의 ID를 0x121로, 기대 데이터를 00과 02로 바꿔 동일하게 검증한다. 물리 선로의 비트 스터핑과 실제 지연은 이 실험의 범위 밖이다.',
  fix:'vcan 모듈을 찾지 못하면 현재 VM 커널의 CAN 지원과 배포판 추가 모듈 패키지를 확인한다. 목록이 비면 링크가 UP인지, 수신·송신 소켓이 구분됐는지, 두 소켓을 송신 전에 바인딩했는지 확인한다.',
  link:['Linux · SocketCAN과 가상 장치','https://docs.kernel.org/networking/can.html']
};

window.FIELD[12] = {
  title:'관측 지연에 따라 달라지는 추종 곡선 그리기',
  env:'PC · Python 3.10 이상 · 웹 브라우저 · 파일을 쓸 수 있는 빈 폴더. 표준 라이브러리만 사용한다. 가상 축 전용이며 구동기 연결은 필요 없다.',
  aim:'100ms 시간 상수의 정규화된 1차 모델을 10ms마다 갱신한다. 측정 지연만 0, 30, 60ms로 바꾸며 목표가 내려간 이후의 반응을 비교한다. 전체 구간의 절대 오차 적분 근사와 최고·최저값을 기록한다.',
  steps:[
    ['track.py','다음 코드를 현재 폴더에 track.py로 저장한다. 목표는 1초 동안 0.6이고 다음 1초는 0.2다. 현재 목표를 미리 더하고 오차에는 이득 3을 사용한다. 출력은 −1에서 1 사이로 제한한다.',`from pathlib import Path

dt, count, gain = 0.01, 200, 3.0
target = [0.6 if k < 100 else 0.2 for k in range(count)]
curves = []
for delay, color in [(0, "#09876e"), (3, "#4250cc"), (6, "#b74609")]:
    y = [0.0]
    for k, r in enumerate(target):
        seen = y[max(0, k-delay)]
        u = max(-1, min(1, r + gain*(r-seen)))
        y.append(y[-1] + dt*(u-y[-1])/0.1)
    area = dt*sum(abs(r-z) for r, z in zip(target, y))
    print(f"{delay*10} ms  max={max(y):.4f}  min={min(y):.4f}  IAE={area:.4f}")
    curves.append((f"{delay*10} ms", color, y))

svg = ['<svg xmlns="http://www.w3.org/2000/svg" width="900" height="470">',
       '<rect width="100%" height="100%" fill="white"/>',
       '<g font-family="sans-serif" font-size="15" fill="#253248">']
for value in [-0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8, 1.0]:
    h = 290-240*value
    svg.append(f'<path d="M60 {h} H860" stroke="#e1e5ee"/>')
    svg.append(f'<text x="12" y="{h+5}">{value}</text>')
for k in range(0, count+1, 50):
    svg.append(f'<text x="{48+4*k}" y="418">{k*dt:.1f}s</text>')
svg.append('<text x="60" y="448">Time (s) / normalized speed</text>')
svg.append('<path d="M60 146 H460 V242 H860" stroke="#202938" '
           'fill="none" stroke-dasharray="6 5" stroke-width="2"/>')
svg.append('<text x="60" y="28">Target (dashed)</text>')
for j, (label, color, y) in enumerate(curves):
    points = " ".join(f"{60+4*k},{290-240*v:.2f}" for k,v in enumerate(y))
    svg.append(f'<text x="{270+140*j}" y="28" fill="{color}">{label}</text>')
    svg.append(f'<polyline points="{points}" stroke="{color}" '
               'stroke-width="2.5" fill="none"/>')
svg.append('</g></svg>')
Path("tracking.svg").write_text("".join(svg), encoding="utf-8")`],
    ['저장과 비교','Linux와 macOS에서는 다음 명령을, Windows에서는 py -3 track.py를 실행한다. 생성한 tracking.svg를 브라우저에서 연다.',`python3 track.py`],
    ['이득을 바꾸는 실험','출력한 원본을 다른 이름으로 보관한 뒤 첫 설정 줄을 다음과 같이 바꾸고 재실행한다. 같은 60ms 지연에서 오차 면적과 최솟값이 어떻게 달라졌는지 비교한다.',`dt, count, gain = 0.01, 200, 1.5`]
  ],
  verify:'기본 이득에서 지연 0, 30, 60ms의 절대 오차 적분 근사는 각각 0.0361, 0.0582, 0.3134다. 60ms 곡선의 최솟값은 약 −0.2603이다. 목표·출력·지연·시간 단위를 표시하고 모델의 결과와 실제 장비 측정값을 구별한다.',
  fix:'파일 생성 오류가 나면 빈 작업 폴더의 쓰기 권한을 확인한다. 목표 전환 시점이 1초와 다르면 dt와 100번째 샘플을 확인한다. 곡선이 기대와 다르면 제어 계산에서 과거 측정값을 사용하고, 장치 모델 갱신에서는 현재 상태를 사용했는지 대조한다.',
  link:['WPILib · 제어 시스템의 지연과 한계','https://docs.wpilib.org/en/stable/docs/software/advanced-controls/introduction/common-control-issues.html']
};
