// The primary 18 sessions use one project directory. FIELD contains optional extensions.
const practicums = [
 null,
 ['C로 로봇 관절의 움직임 계산하기',
  '회전 속도와 경과 시간으로 다음 각도를 구하고, 관절이 목표 각도에서 멈추도록 합니다.',
  '개발 PC · C','개발 PC에 설치한 C 컴파일러와 Python 3',
  '관절이 1 ms에 최대 4 mrad(밀리라디안)씩 회전한다면 20 ms 동안 최대 80 mrad를 움직일 수 있습니다. 목표까지 50 mrad만 남았다면 50 mrad만 움직이면 됩니다. 어느 방향으로 돌려도 목표를 지나치지 않도록 mcu/src/control.c의 step_position 함수를 완성하세요.',
  'python3 check.py 1',
  '처음 각도가 0 mrad일 때 목표를 240 mrad로 정하면 20 ms 뒤의 각도는 80 mrad입니다. 목표를 −50 mrad로 바꾸고 0에서 다시 시작하면 20 ms 뒤에는 이미 −50 mrad에서 멈춰 있습니다. 다음 실습에서는 컴파일러가 이 계산을 어떤 명령어로 바꾸는지 살펴봅니다.'],
 ['C 코드를 컴파일하고 Arm 명령어 읽기',
  '관절 각도를 계산하는 함수의 입력값과 결과가 Cortex-M3의 어느 레지스터에 담기는지 찾습니다.',
  '개발 PC · Arm GNU','실습 01의 control.c',
  'PC에서 시험한 C 함수를 STM32의 Cortex-M3용으로 컴파일합니다. 함수 안의 계산을 따로 볼 수 있도록 -fno-inline 옵션을 사용합니다. 아래 명령으로 step_position의 기계어를 읽고, 현재 각도와 목표 각도, 경과 시간이 각각 어디에 들어오는지 찾으세요.',
  `arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -O1 -fno-inline -ffreestanding -g -c mcu/src/control.c -o control.o
arm-none-eabi-readelf -h control.o
arm-none-eabi-objdump -d --disassemble=step_position control.o`,
  'ELF 헤더에서 Machine은 ARM, Type은 REL로 표시됩니다. 세 인수는 r0, r1, r2로 들어오고 계산 결과는 r0에 담깁니다. 다음 실습에서는 이 코드에 부팅에 필요한 시작 코드와 메모리 배치 정보를 더합니다.'],
 ['STM32 보드에서 첫 펌웨어 실행하기',
  '보드를 리셋한 뒤 메모리를 초기화하고 첫 관절 각도를 출력하기까지의 과정을 따라갑니다.',
  'NUCLEO-F103RB · 베어메탈','실습 02의 Arm 빌드와 메모리 지도',
  '전원을 켰을 때 STM32가 어느 주소에서 실행을 시작하는지 확인합니다. bare/memory.ld에서 플래시와 SRAM의 범위를 구하고, bare/boot.c에서 .data를 복사하고 .bss를 0으로 채우는 코드를 찾으세요. 아래 명령으로 부팅 주소를 확인한 뒤 1단계 안내에 따라 boot.elf를 보드에 올립니다.',
  `bash bare/build.sh f103
python3 mcu/tests/image.py bare
arm-none-eabi-objdump -s -j .vectors bare/build-f103/boot.elf`,
  '초기 스택 포인터(MSP)는 0x20005000입니다. 리셋 벡터의 마지막 비트가 1이면 Thumb 명령어로 실행합니다. USART2에서 ms,target,pos와 여섯 행의 값을 확인하세요. 이번에는 시간 값을 코드에 미리 넣었고, 다음 실습부터는 보드의 타이머로 시간을 잽니다.'],
 ['UART로 관절 각도 제어하기',
  'PC에서 목표 각도를 보내고, STM32의 타이머로 잰 시간에 따라 관절 각도를 계산합니다.',
  'NUCLEO-F103RB · 베어메탈','실습 03의 리셋 코드와 PA2·PA3',
  '미리 정해 둔 목표 각도를 PC에서 보내는 값으로 바꿉니다. 실습 03에서 함께 만든 uart.elf를 보드에 올리고, SysTick이 1 ms마다 시간을 세는 부분과 input_byte가 명령을 조립하는 부분을 찾으세요. 직렬 모니터를 닫고 아래 PORT를 실제 ST-LINK 포트에 맞춘 뒤 안내에 따라 보드를 리셋합니다.',
  `ls -l /dev/serial/by-id/
export PORT=/dev/ttyACM0
python3 mcu/tests/probe.py --serial "$PORT"`,
  '허용 각도를 넘는 명령에는 LIMIT, 이미 처리한 순번에는 STALE이 돌아옵니다. 다음 실습에서는 Zephyr로 옮긴 뒤에도 같은 명령에 같은 응답이 오는지 확인합니다.'],
 ['STM32에 Zephyr RTOS 포팅하기',
  '기존 제어 코드를 Zephyr의 타이머와 UART 드라이버로 옮겨 같은 보드에서 동작을 비교합니다.',
  'NUCLEO-F103RB · Zephyr 4.2.0','실습 04의 핀과 명령 규약, control.c',
  'STM32의 핀과 통신 속도를 Zephyr에 알려 줍니다. 2단계 안내에 따라 개발 도구를 준비하고, Zephyr가 지원하는 STM32 칩을 바탕으로 axis_f103.dts에 보드의 USART2 설정을 작성하세요. 각도 계산은 그대로 두고 시간 측정과 통신을 커널 타이머와 UART 드라이버에 맡깁니다.',
  `. "$HOME/pai-west42/bin/activate"
export ZEPHYR_BASE="$HOME/pai-z42/zephyr"
west build -p always -b axis_f103 -d mcu/build-f103 mcu -- -DBOARD_ROOT="$PWD/bsp"
python3 check.py 2`,
  '빌드 결과인 장치 트리(DTS)와 실행 파일(ELF)을 확인합니다. 2단계 안내에 따라 펌웨어를 보드에 올리고 실습 04의 probe.py로 응답을 비교하세요. 이제 이 보드에 명령을 보낼 리눅스 시스템을 준비합니다.'],
 ['가상 ARM64 보드에서 부트로더 실행하기',
  'QEMU에서 U-Boot를 실행하고 리눅스 커널을 올릴 메모리 위치를 정합니다.',
  'PC · QEMU ARM64 virt','실습 05에서 Zephyr를 올린 STM32 보드',
  'STM32에 명령을 보낼 컴퓨터를 PC 안에 가상 ARM64 보드로 구성합니다. 3단계 안내에 따라 TF-A와 U-Boot를 준비하고, BL1과 펌웨어 패키지(FIP)를 빌드해 가상 플래시에 넣습니다. 자동 부팅을 멈추고 U-Boot에서 bdinfo로 메모리 범위를 확인하세요. Ctrl+A를 누른 뒤 X로 종료합니다.',
  `bash linux/chain.sh build
bash linux/chain.sh loader`,
  '부팅 로그에서 BL2가 BL31과 BL33을 불러온 뒤 U-Boot가 시작되는 순서를 찾으세요. 여기서 BL33은 U-Boot입니다. 커널과 초기 파일시스템, 장치 트리를 서로 겹치지 않게 배치할 주소를 정합니다.'],
 ['ARM64용 실시간 리눅스 커널 빌드하기',
  'PREEMPT_RT를 켜고, 부팅할 때 가장 먼저 실행할 프로그램을 초기 파일시스템에 넣습니다.',
  'QEMU ARM64 virt · Linux 6.12','실습 06의 펌웨어와 RAM 적재 계획',
  '가상 ARM64 보드에서 실행할 리눅스 커널을 개발 PC에서 빌드합니다. 3단계 안내에 따라 커널 소스를 지정하고 PREEMPT_RT와 직렬 콘솔, 장치 트리 지원을 켭니다. 첫 프로그램인 init.c를 정적으로 링크해 초기 파일시스템에 넣고, 아래 명령으로 커널 설정과 실행 파일 형식을 확인하세요.',
  `export KERNEL_SRC="$HOME/src/linux-6.12"
bash linux/build.sh kernel
bash linux/build.sh root
grep -E '^CONFIG_(PREEMPT_RT|HZ|OF)=' linux/out/kernel/.config
file linux/out/init linux/out/kernel/arch/arm64/boot/Image`,
  '커널 Image와 초기 파일시스템 root.cpio가 만들어집니다. 커널에 포함한 드라이버가 어느 장치를 맡을지 다음 실습에서 장치 트리로 지정합니다.'],
 ['장치 트리에 관절의 회전 범위 지정하기',
  '부팅 방식이 달라도 리눅스가 같은 각도 제한을 읽을 수 있도록 장치 설정을 작성합니다.',
  'QEMU ARM64 virt · 장치 트리','실습 07의 커널과 초기 파일시스템',
  '관절이 양쪽으로 최대 800 mrad까지 회전할 수 있다고 정합니다. linux/limit.dtso에 book-axis 노드를 만들고 장치 종류와 각도 제한을 적으세요. 커널을 바로 실행할 때와 U-Boot를 거칠 때 사용하는 원본 장치 트리가 다르므로 두 트리에 같은 설정을 덧붙입니다.',
  `bash linux/build.sh dtb
bash linux/chain.sh dtb
fdtget -t s linux/out/chain.dtb /book-axis compatible
fdtget -t u linux/out/chain.dtb /book-axis book,limit-mrad`,
  'book.dtb와 chain.dtb에서 book,limit-mrad 값이 모두 800인지 확인하세요. 다음 실습에서는 드라이버가 이 값을 읽어 사용자 프로그램에 전달합니다.'],
 ['리눅스에서 관절의 각도 제한 적용하기',
  '커널 드라이버가 읽은 회전 범위에 맞춰 사용자 프로그램이 명령을 조정하는지 확인합니다.',
  'QEMU ARM64 virt · 플랫폼 드라이버','실습 08의 장치 속성과 커널',
  '허용 범위보다 큰 각도를 요청하고 그 값이 어디서 바뀌는지 추적합니다. linux/book_limit.c에서 장치를 찾는 표와 probe 함수를 읽고 init.c가 제한값을 가져오는 부분을 찾으세요. 아래 시험은 TF-A와 U-Boot를 거쳐 커널을 부팅합니다. 로그에서 드라이버가 인식한 각도 제한을 확인하세요.',
  `python3 check.py 3
grep -E 'BL2: Loading|U-Boot 20|Starting kernel|probe limit|READY AP|^C 1 ' linux/out/chain.log`,
  '사용자가 900 mrad를 요청해도 리눅스는 800 mrad까지만 허용합니다. 이 값은 보드에 보낼 목표 각도입니다. 관절이 실제로 어디까지 움직였는지는 STM32의 응답에서 확인합니다.'],
 ['제어 주기와 통신 지연 측정하기',
  'STM32가 각도를 계산하는 주기와 PC가 명령을 보내고 응답을 받기까지 걸리는 시간을 따로 잽니다.',
  'NUCLEO와 PC · 주기 측정','실습 05의 Zephyr 펌웨어와 실습 04에서 확인한 직렬 포트',
  '보드가 1 ms마다 각도를 계산하면 PC도 1 ms 안에 응답을 받을 수 있을까요? 실습 04에서 지정한 PORT로 두 관절에 명령을 보내세요. T 명령으로 보드의 타이머 간격을 읽고, PC에서 잰 왕복 시간과 비교합니다.',
  `python3 mcu/tests/schedule.py --serial "$PORT"
head -5 arm/out/timing.csv`,
  '관절 C와 D는 각각 +120 mrad와 −120 mrad에 도달합니다. 보드의 계산 주기는 1 ms, PC가 같은 관절에 명령을 보내는 간격은 40 ms입니다. timing.csv의 rtt_ms 열에서 실제 통신에 걸린 시간을 확인하세요. 다음 실습에서는 이 경로에 리눅스를 연결합니다.'],
 ['리눅스에서 STM32로 제어 명령 보내기',
  '리눅스가 보낸 목표 각도와 STM32가 돌려준 현재 각도를 명령 번호로 짝지어 봅니다.',
  'ARM64 virt ↔ PC ↔ NUCLEO','실습 09의 리눅스 부팅 이미지와 실습 10의 통신 설정',
  'PC를 통해 가상 ARM64 보드와 STM32를 연결합니다. 첫 요청이 두 보드를 거쳐 돌아오는 과정을 따라가세요. 기록에서 순번이 1인 PC의 요청(P), 리눅스가 보낸 명령(C), STM32의 응답(S), 리눅스가 PC로 돌려준 응답(R S)을 찾습니다.',
  `python3 -m arm.single --chain --serial "$PORT" --open-loop
grep -E ',(P 1 |C 1 |S 1 |R S 1 )' arm/out/axis-uart.csv
cp arm/out/axis-uart.csv arm/out/open-loop.csv`,
  '900 mrad를 요청하면 리눅스는 목표를 800 mrad로 제한합니다. STM32가 첫 명령을 받은 순간의 관절 각도는 아직 0 mrad입니다. 다음 실습에서는 이렇게 돌려받은 현재 각도로 다음 명령을 계산합니다.'],
 ['피드백으로 관절의 각도 오차 줄이기',
  '각도 오차를 다음 명령에 반영하는 비율을 바꾸고 목표에 얼마나 가까워지는지 비교합니다.',
  'ARM64 리눅스와 NUCLEO · 관절 한 개','실습 11의 순번과 위치 응답',
  '목표가 600 mrad이고 현재 각도가 160 mrad라면 오차는 440 mrad입니다. 현재 각도에 오차의 65%를 더하면 다음에 보낼 명령은 446 mrad입니다. 이 계산을 arm/control.py의 feedback에 구현하세요. 실행할 때마다 안내에 따라 보드를 리셋하고 반영 비율(이득)을 0.65와 0.35로 바꿔 봅니다.',
  `python3 check.py 4
python3 -m arm.single --chain --serial "$PORT" --goal 600 --gain 0.65
python3 -m arm.single --chain --serial "$PORT" --goal 600 --gain 0.35`,
  '같은 횟수만큼 명령을 보낸 뒤 목표에서 얼마나 떨어져 있는지 비교하세요. PC 모형은 40 ms 간격으로 계산합니다. 보드에서는 실제 응답 시각도 함께 살펴보세요. 다음 실습에서는 이 제어기를 로봇 팔의 두 관절에 각각 적용합니다.'],
 ['팔 끝의 좌표로 두 관절의 각도 구하기',
  '역기구학으로 목표 지점에 도달하는 데 필요한 어깨와 팔꿈치의 회전 각도를 계산합니다.',
  'ARM64 리눅스와 NUCLEO · 2축 로봇 팔','실습 12의 위치 제어기',
  '어깨에서 팔꿈치까지는 180 mm, 팔꿈치에서 팔 끝까지는 140 mm입니다. 팔 끝을 원하는 좌표로 옮길 수 있도록 arm/geometry.py의 inverse 함수를 완성하세요. 팔꿈치의 기준 각도는 1.2 rad입니다. 구한 두 각도를 C와 D 명령으로 같은 직렬 포트에 차례로 보냅니다.',
  `python3 check.py 5
python3 -m arm.geometry
python3 -m arm.demo --chain --serial "$PORT" --mode control`,
  'nucleo-control.csv에서 목표 좌표와 두 관절의 각도, 팔 끝의 좌표를 확인하세요. 다음 실습에서는 두 각도에 관절 이름을 붙이고 단위를 바꿔 ROS 2로 전송합니다.'],
 ['ROS 2로 로봇 팔의 움직임 기록하기',
  '두 관절의 각도를 하나의 메시지로 보내고, 수신한 값으로 팔 끝의 위치를 구합니다.',
  '개발 PC · ROS 2 Jazzy','실습 13의 관절 순서와 mrad 단위',
  '어깨와 팔꿈치가 같은 시각에 어떤 각도였는지 기록합니다. 5단계 안내에 따라 ROS 2를 준비하고 터미널 A에서 관찰 프로그램을, B에서 제어기를 실행하세요. J 명령으로 두 각도를 함께 읽어 관절 이름을 붙이고, 단위를 mrad에서 rad로 바꿉니다.',
  `# 터미널 A
source /opt/ros/jazzy/setup.bash
export ROS_DOMAIN_ID=73 ROS_AUTOMATIC_DISCOVERY_RANGE=LOCALHOST
python3 -m arm.ros

# 터미널 B
source /opt/ros/jazzy/setup.bash
export ROS_DOMAIN_ID=73 ROS_AUTOMATIC_DISCOVERY_RANGE=LOCALHOST
python3 -m arm.demo --chain --serial "$PORT" --mode control --ros`,
  '관찰 프로그램은 /arm/joint_states 토픽에서 두 각도를 받아 팔 끝의 좌표를 계산합니다. nucleo-control-states.csv에서 한 쌍으로 기록된 값을 확인하세요. ROS 2 없이 진행할 때는 실습 13의 nucleo-control.csv로 다음 실습을 할 수 있습니다.'],
 ['시뮬레이션과 보드 실행 결과 비교하기',
  '같은 경로를 따라갈 때 이동 중에 생기는 오차와 목적지에 도착했을 때 남는 오차를 따로 비교합니다.',
  '개발 PC · 시뮬레이션과 보드 실행 기록','실습 13과 14에서 얻은 관측과 명령',
  '실습 13에서 로봇 팔이 거친 세 지점을 PC에서도 같은 순서로 따라갑니다. PC 모형은 정확히 40 ms마다 움직이고, 보드에서는 명령이 도착한 시각에 따라 움직임이 달라집니다. 두 기록의 48번째 명령과 응답을 나란히 놓고 차이를 찾으세요.',
  `python3 -m arm.demo --mode control
python3 -m arm.inspect arm/out/nucleo-control.csv --compare arm/out/pc-control.csv --sample 48`,
  '각 지점의 도착 오차(end_errors_mm)와 이동 중 가장 크게 벌어진 거리(peak_tracking_mm)를 비교합니다. 다음 실습에서는 더 많은 지점에 대해 목표 좌표와 관절 각도, 그때 내린 명령을 기록해 학습 데이터로 씁니다.'],
 ['제어 기록으로 AI 모델 학습시키기',
  '목표 좌표와 현재 관절 각도를 입력으로, 제어기가 내린 두 관절의 명령을 정답으로 사용합니다.',
  '개발 PC · Python, ARM64 리눅스와 NUCLEO','실습 15의 경로 생성기와 제어 기록',
  '직접 만든 제어기가 로봇 팔을 움직이는 과정을 기록합니다. 목적지마다 이동 중에 24번, 도착한 뒤에 12번 기록하고 출발 자세로 돌아오는 구간은 뺍니다. 목표 좌표와 직전 관절 각도를 입력으로, 제어기가 두 관절에 보낸 명령을 정답으로 삼아 모델을 학습시킵니다.',
  `python3 -m arm.dataset --chain --serial "$PORT"
python3 -m arm.learn --episodes arm/out/nucleo-episodes.csv --float-only`,
  '목적지 81개에서 각각 36번씩 기록하면 학습 데이터는 2,916행입니다. 평가용으로는 학습에 쓰지 않은 목적지 16개를 남겨 둡니다. 다음 실습에서는 모델의 가중치를 부동소수점 수에서 정수로 바꿉니다.'],
 ['학습한 모델을 ARM64 리눅스에서 실행하기',
  '모델의 가중치를 정수로 바꾸고, 같은 입력을 받은 PC와 ARM64가 같은 명령을 내리는지 확인합니다.',
  'ARM64 리눅스 · 모델 추론 프로그램','실습 16의 시연 CSV와 실수 모델',
  '학습한 모델을 리눅스 보드에서 실행할 수 있도록 옮깁니다. arm/learn.py에서 각 관절의 가중치를 정수로 바꾸는 양자화 코드를 완성하세요. 변환한 가중치를 C 헤더 파일에 담고, 그 값을 읽어 명령을 계산하는 프로그램을 기존 커널의 초기 파일시스템에 넣습니다.',
  `python3 check.py 6
python3 -m arm.learn --episodes arm/out/nucleo-episodes.csv
bash arm/build.sh
python3 -m arm.demo --chain --serial "$PORT" --mode edge`,
  'ARM64가 내린 명령을 PC의 계산 결과와 대조하세요. 가중치 저장에는 정수를, 계산에는 배정밀도 실수를 씁니다. 마지막 실습에서는 이 모델이 내린 명령으로 로봇 팔이 어떤 경로를 따라가는지 살펴봅니다.'],
 ['기존 제어기와 AI 모델의 경로 오차 비교하기',
  '같은 출발 자세에서 같은 세 지점을 지나도록 명령하고, 두 방식으로 움직인 팔 끝의 경로를 비교합니다.',
  'ARM64 AP와 NUCLEO · 2축 로봇 팔','실습 01의 C 함수부터 실습 17의 모델까지',
  '같은 로봇 팔을 직접 설계한 제어기와 학습한 모델로 한 번씩 움직입니다. 펌웨어와 관절의 회전 범위, 목표 경로는 그대로 둡니다. 두 기록의 48번째 입력과 명령을 비교하고, 그 명령에 대한 응답이 다음 입력에 어떻게 반영됐는지 확인하세요.',
  `python3 -m arm.demo --chain --serial "$PORT" --mode control
python3 -m arm.demo --chain --serial "$PORT" --mode edge
python3 -m arm.inspect arm/out/nucleo-edge.csv --compare arm/out/nucleo-control.csv --sample 48`,
  '이동 중 가장 큰 오차와 각 지점에 도착했을 때의 오차를 따로 비교하세요. 새 목표 지점 세 개를 정해 같은 비교를 반복합니다. 팔 길이나 작업 범위를 바꾸면 어떤 코드를 그대로 쓸 수 있고 어떤 데이터로 모델을 다시 학습해야 할지 정리해 보세요.']
];
for(let n=1;n<=18;n++){
 const [name,summary,environment,previous,plan,commands,result]=practicums[n];
 BOOK[n].practical={name,summary,environment,previous,plan,commands,result};
}
