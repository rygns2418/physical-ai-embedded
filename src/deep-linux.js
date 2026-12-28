window.DEEP[7] = {
  at:2,
  title:'소스에서 빌드한 ARM64 커널로 첫 프로세스 실행하기',
  intro:'07단원 확장 실습에서 기성 커널의 부팅을 먼저 확인한다. 같은 root.gz와 같은 가상 보드를 유지하고 커널 한 가지를 바꿔 실험한다.',
  body:[
    ['작업 폴더를 어디에 둘까','Ubuntu 24.04 또는 WSL2의 리눅스 홈 아래에 공백 없는 전용 폴더를 만들고 07단원의 root.gz를 넣는다. 이 폴더에서 아래 명령들을 한 번에 실행한다. 소스와 빌드 결과를 저장할 넉넉한 공간이 필요하다. 아래의 Linux 6.12 태그는 재현을 위한 교육용 기준이다. 게스트는 네트워크에 연결하지 않는다.'],
    ['O= 인수는 어떤 문제를 푸는가','같은 소스에서 기본 설정과 실시간 설정을 각각 만들면 두 빌드의 생성 헤더와 .config가 섞일 수 있다. 출력 경로를 지정하면 설정부터 Image까지 그 경로에 모인다. 여기서는 base를 기본 빌드로 남겨 10단원의 rt 결과와 비교한다. ARCH는 대상 아키텍처이고 CROSS_COMPILE은 대상 도구 이름에 붙일 접두사다.'],
    ['왜 Image만 빌드해도 되는가','이번 게스트는 직렬 콘솔과 RAM에 푼 초기 파일시스템으로 시작한다. QEMU가 하드웨어 설명을 만들고 직접 커널에 진입하며 초기 프로그램에 필요한 기능은 내장 설정을 전제로 한다. 외부 디스크나 추가 모듈에 의존하는 보드로 옮길 때는 이 생략 조건을 다시 검토한다.']
  ],
  sample:`(
set -eu
test -s root.gz
sudo apt update
sudo apt install git build-essential bc bison flex libssl-dev libelf-dev gcc-aarch64-linux-gnu binutils-aarch64-linux-gnu qemu-system-arm
git clone --depth 1 --branch v6.12 https://github.com/torvalds/linux.git linux-6.12
export ARCH=arm64 CROSS_COMPILE=aarch64-linux-gnu-
make -C linux-6.12 O="$PWD/base" defconfig
make -C linux-6.12 O="$PWD/base" -j2 Image
grep -E '^CONFIG_(BLK_DEV_INITRD|SERIAL_AMBA_PL011_CONSOLE)=y' base/.config
timeout 60s qemu-system-aarch64 -M virt -cpu cortex-a57 -m 512M \\
  -nographic -monitor none -nic none -no-reboot \\
  -kernel base/arch/arm64/boot/Image -initrd root.gz \\
  -append 'console=ttyAMA0 rdinit=/init'
)`,
  read:'Linux version 6.12로 시작하는 버전 정보와 FIRST pid=1, aarch64를 순서대로 찾는다. 콘솔은 보이지만 /init에서 실패하면 root.gz를 살피고, 출력 자체가 없으면 Image 경로와 콘솔 설정을 확인한다. 재빌드할 때는 이미 받은 git clone 행을 생략한다.',
  link:['Linux 6.12 · Kbuild의 출력 경로와 컴파일 대상','https://docs.kernel.org/6.12/kbuild/kbuild.html']
};

window.DEEP[8] = {
  at:3,
  title:'장치 트리에는 42인데 인터럽트 로그에는 왜 31이 보일까?',
  intro:'UART 수신마다 인터럽트 수가 오르지만 트리의 번호로 검색하면 해당 행이 보이지 않는다. 같은 신호를 가리키는 세 종류의 번호를 구별한다.',
  body:[
    ['셀의 해석자를 먼저 찾는다','interrupts 속성의 의미를 결정하는 노드는 해당 인터럽트 컨트롤러다. interrupt-parent를 직접 지정하거나 상위 계층을 통해 이를 찾는다. 이 예는 세 셀을 쓰는 Arm GICv3의 일반 공유 주변장치 인터럽트(SPI)를 가정한다. 여기서 SPI는 직렬 통신 버스의 약자와 철자만 같다.'],
    ['42에서 74가 되는 이유','예제의 첫 셀 0은 일반 SPI 유형을 선택한다. 둘째 셀 42는 해당 유형 안에서의 오프셋이다. 일반 SPI는 GIC의 INTID 32부터 시작하므로 32 + 42 = 74다. 셋째 셀 4는 높은 레벨에서 활성화되는 조건이다. GPIO 인터럽트 컨트롤러처럼 다른 바인딩에서는 같은 세 숫자에 이 계산을 적용할 수 없다.'],
    ['31이라는 번호의 수명','리눅스 IRQ 도메인은 컨트롤러 안의 번호와 커널 전체에서 사용하는 IRQ 번호를 연결한다. 아래 예에서는 하드웨어 번호 74가 리눅스 IRQ 31에 연결됐다. 이 관계는 장치 초기화 순서나 커널 구성에 따라 달라질 수 있다. 드라이버에서는 플랫폼 자원에서 IRQ를 조회하고 관찰한 번호를 상수로 박아 넣지 않는다.']
  ],
  sample:`/* 교육용 DTS 일부 */
interrupt-parent = <&gic>;
interrupts = <0 42 4>;

# /proc/interrupts의 형식을 단순화한 관측 예
        CPU0  CPU1    chip    hwirq   type   name
 A  31:  120    10    GICv3      74   Level  lab-uart
 B  31:  123    15    GICv3      74   Level  lab-uart`,
  read:'두 시점의 CPU별 증가량은 3과 5이므로 관측 구간에서 총 8회 처리됐다. 수신 바이트 수와 직접 같다고 결론 내리기 전에 FIFO 임계값과 묶음 처리를 확인한다. /proc/interrupts의 열 구성은 플랫폼에 따라 달라질 수 있다.',
  link:['Linux · 하드웨어 IRQ와 리눅스 IRQ의 대응','https://docs.kernel.org/core-api/irq/irq-domain.html']
};

window.DEEP[9] = {
  at:4,
  title:'두 레지스터에서 읽은 64비트 누적량이 갑자기 작아졌다',
  intro:'가상 엔코더의 64비트 누적 카운트는 계속 증가한다. 상위와 하위 절반을 각각 32비트로 읽으면 특정 경계에서만 과거 값처럼 보일 수 있다.',
  body:[
    ['두 번의 읽기는 서로 다른 순간이다','한 번에 32비트만 읽을 수 있는 가상 장치가 상위 HI와 하위 LO 레지스터를 제공한다고 하자. LO가 0xffffffff에서 0으로 돌아갈 때 HI도 1 증가한다. 두 읽기 사이에 이 변화가 생기면 상위는 이전 값, 하위는 새 값인 조합이 만들어진다. 합성한 숫자가 실제로 존재했던 값인지 확인해야 한다.'],
    ['잠금으로 막을 수 있는 변화는 무엇인가','커널 잠금으로 다른 소프트웨어의 동시 접근을 제한해도 독립된 장치의 계수기는 계속 움직인다. 먼저 장치 명세에서 스냅샷 명령, 지정된 읽기 순서, 한쪽을 읽을 때 다른 쪽을 고정하는 래치가 있는지 확인한다. 읽을 때 지워지는 상태 레지스터에는 반복 읽기 자체가 부작용을 만든다.'],
    ['세 번 읽는 방법의 전제','이 예의 계수기는 읽기 부작용 없이 단조 증가하며 각 절반의 읽기가 원자적이다. HI를 한 번 읽고 LO를 읽은 뒤 HI를 다시 읽는다. 두 HI가 다르면 이번 값을 버리고 재시도한다. 짧은 구간에 전체 계수기가 한 바퀴 돌거나 리셋되지 않는다는 전제도 필요하다. 실제 구현에서는 재시도 상한과 실패 보고 경로를 둔다.']
  ],
  sample:`관측 순서    읽은 곳     반환한 32비트
1            HI         0x00000001
             ── 하위 카운터가 0으로 복귀 ──
2            LO         0x00000002
3            HI         0x00000002
             ── 재시도 ──
4            HI         0x00000002
5            LO         0x00000006
6            HI         0x00000002`,
  read:'1·2번만 합치면 0x0000000100000002가 된다. 3번의 상위 값이 달라 첫 결과는 폐기한다. 4·6번은 같으므로 5번을 읽은 시점의 값은 2 × 2³² + 6 = 8,589,934,598이다. 장치가 별도 래치 규칙을 제공하면 그 규칙을 우선한다.',
  link:['Linux · 장치 입출력과 분할 64비트 접근','https://docs.kernel.org/driver-api/device-io.html']
};

window.DEEP[10] = {
  at:4,
  title:'같은 소스로 PREEMPT_RT를 선택하고 실제 부팅 결과 확인하기',
  intro:'07단원 심화 실습의 linux-6.12, base/.config, root.gz가 있는 폴더에서 시작한다. 호스트 커널과 부트로더 설정은 유지하고 QEMU에서 새 빌드만 실행한다.',
  body:[
    ['설정이 사라지는 까닭','Linux 6.12의 PREEMPT_RT 메뉴는 EXPERT 설정과 아키텍처의 ARCH_SUPPORTS_RT 지원에 의존한다. 이 버전의 ARM64는 해당 지원을 선언한다. 커널 설정에는 상호 배타적인 선점 모델이 있으므로 기존 모델 선택을 해제하고 RT를 요청한다. Kconfig가 의존성을 정리한 뒤에 최종 결과를 검사한다.'],
    ['A와 B를 구별할 표식','기본 설정 파일을 별도 출력 디렉터리에 복사한다. 새 빌드의 로컬 버전에 -bookrt를 붙여 실행 중인 이미지의 출처를 구별한다. 기록할 핵심 증거는 최종 .config의 PREEMPT_RT와 부팅 로그의 커널 버전이다. 이름표는 어떤 이미지를 골랐는지는 알려 주지만 기능이 활성화됐다는 증거를 대신할 수 없다.'],
    ['성능 측정은 다른 실험이다','07단원의 초기 RAM에는 첫 프로세스를 실행할 최소 도구만 있다. 아래 절차는 RT 구성과 부팅을 확인한다. 지연 비교에는 양쪽에서 동일한 cyclictest 실행 파일과 사용자 공간, 시험 부하를 갖춰야 한다. 확장 실습을 별도의 VM에서 수행했다면 이 ARM64 이미지의 성능 수치와 혼합하지 않는다.']
  ],
  sample:`(
set -eu
test -s root.gz
test -s base/.config
export ARCH=arm64 CROSS_COMPILE=aarch64-linux-gnu-
mkdir rt
cp base/.config rt/.config
linux-6.12/scripts/config --file rt/.config \\
  -e EXPERT -d PREEMPT -d PREEMPT_DYNAMIC \\
  -e PREEMPT_RT --set-str LOCALVERSION "-bookrt"
make -C linux-6.12 O="$PWD/rt" olddefconfig
grep '^CONFIG_PREEMPT_RT=y$' rt/.config
make -C linux-6.12 O="$PWD/rt" -j2 Image
timeout 60s qemu-system-aarch64 -M virt -cpu cortex-a57 -m 512M \\
  -nographic -monitor none -nic none -no-reboot \\
  -kernel rt/arch/arm64/boot/Image -initrd root.gz \\
  -append 'console=ttyAMA0 rdinit=/init'
)`,
  read:'grep이 실패하면 빌드 전에 멈춘다. rt/.config에서 EXPERT와 ARCH_SUPPORTS_RT를 먼저 확인한다. 성공한 경우 게스트의 Linux version 행에서 -bookrt와 PREEMPT_RT를 찾고 FIRST pid=1까지 확인한다. 재시도할 때는 전용 rt 폴더임을 확인한 뒤 mkdir과 복사 단계를 생략한다.',
  link:['Linux 6.12 · 선점 모델의 Kconfig 원문','https://github.com/torvalds/linux/blob/v6.12/kernel/Kconfig.preempt']
};

window.DEEP[11] = {
  at:4,
  title:'프레임은 도착했는데 관절 각도가 256배 커졌다',
  intro:'같은 CAN 메시지를 받은 두 프로그램이 서로 다른 값을 표시한다. 소켓에 전달하는 프레임 구조와 응용 프로그램에서 정의하는 데이터 형식을 따로 조사한다.',
  body:[
    ['ID의 바이트 순서와 페이로드의 바이트 순서','리눅스의 Classical CAN 구조체에는 호스트에서 해석하는 can_id와 길이, 최대 8바이트의 데이터 공간이 있다. 소켓 API에 넘기는 구조체의 정수 표현과 네트워크 참여자가 합의한 데이터 표현은 서로 별개다. 애플리케이션이 여러 바이트의 관절 값을 넣을 때 사용할 순서와 단위는 직접 정해야 한다.'],
    ['0만 보내면 놓치는 문제','처음 시험할 때 0x0000이나 0xffff를 쓰면 두 바이트를 바꿔 읽어도 같은 값이 나온다. 대신 한쪽 바이트의 위치가 분명한 0x0001, 0x0100을 보내고 음수까지 확인한다. 단위 변환 전의 정수, 변환 후 물리량, 실제로 기록한 바이트를 한 행에 나란히 적으면 오류의 위치가 드러난다.'],
    ['전송 계약을 시험으로 남기기','이 가상 규약에서 처음 두 바이트는 부호 있는 각도이며 1카운트가 0.1도다. 다음 두 바이트는 부호 없는 순번이다. 둘 다 상위 바이트부터 저장한다. 수신기는 데이터 길이를 먼저 확인하고 필드 단위로 해석한다. 송신과 수신을 같은 잘못된 함수로 검증하는 실수를 피하려고 명세에서 계산한 예시 바이트를 독립적으로 고정한다.']
  ],
  sample:`import struct
for raw in ("00 01 00 07", "01 00 00 08", "ff 85 00 09"):
    payload = bytes.fromhex(raw)
    assert len(payload) == 4
    angle, seq = struct.unpack(">hH", payload)
    swapped, = struct.unpack("<h", payload[:2])
    print(seq, angle / 10, swapped / 10)
assert struct.pack(">hH", -123, 9) == bytes.fromhex("ff 85 00 09")`,
  read:'출력 순서는 순번, 약속한 각도, 거꾸로 읽은 각도다. 첫 행은 7, 0.1, 25.6이고 다음은 8, 25.6, 0.1이다. 세 번째에서 정상 값은 −12.3°다. 256배라는 비율은 특정 입력에서만 성립하므로 일괄 나눗셈으로 보정하면 다른 값에서 다시 깨진다.',
  link:['Linux · SocketCAN 프레임의 메모리 배치','https://docs.kernel.org/networking/can.html']
};

window.DEEP[12] = {
  at:2,
  title:'60Hz로 보이는 진동의 실제 주파수 찾기',
  intro:'모터에 붙인 가상 가속도계의 200Hz 기록에서 60Hz 진동이 보인다. 원래 진동이 140Hz여도 같은 샘플을 만들 수 있는 이유를 계산한다.',
  body:[
    ['파형의 어느 시각을 보는가','센서가 1초에 200번 일정하게 값을 기록하면 관측 시각은 k/200초다. 주파수 f인 코사인파의 표본은 cos(2πfk/200)이다. f에 200Hz를 더하면 위상에 2πk가 더해지므로 매번 같은 값을 읽는다. 코사인은 부호가 반대인 위상에서도 값이 같아 200 − f도 구별하기 어렵다.'],
    ['낮은 주파수로 접혀 보이는 현상','샘플링 주파수 절반인 100Hz를 넘는 140Hz가 이 예에서는 60Hz로 나타난다. 이를 에일리어싱이라고 한다. 이미 200Hz로 수집한 표본에 이동 평균을 적용하면 실제 60Hz와 접힌 140Hz 성분은 같은 영향을 받는다. 이 기록 하나로 두 원인을 분리할 정보가 사라졌기 때문이다.'],
    ['원인을 구별하는 재실험','두 가설의 주파수를 모두 관찰할 수 있게 가상 센서의 표본율을 400Hz로 올려 같은 진동을 다시 기록한다. 낮은 속도로 데이터를 보관하려면 속도를 줄이기 전에 필요한 대역을 보존하고 그 밖의 성분을 충분히 줄이는 필터가 필요하다. 실제 센서에서는 내부 변환 속도와 앱이 값을 읽는 빈도도 구별한다.']
  ],
  sample:`from math import cos, pi

def capture(hz, rate):
    return [cos(2*pi*hz*k/rate) for k in range(20)]

for rate in [200, 400]:
    a, b = capture(60, rate), capture(140, rate)
    gap = max(abs(x-y) for x,y in zip(a,b))
    print(rate, gap < 1e-9, round(a[1], 3), round(b[1], 3))`,
  read:'200Hz에서 두 배열은 수치 오차 안에서 같고 두 번째 표본은 모두 약 −0.309다. 400Hz에서 같은 인덱스의 두 값은 +0.588과 −0.588로 갈라진다. 이 결과는 두 가설을 구별하는 실험이며 임의의 더 높은 주파수 성분까지 없음을 보장하지 않는다.',
  link:['Texas Instruments · 샘플링과 에일리어싱','https://www.ti.com/lit/ta/ssztcf7/ssztcf7.pdf']
};
