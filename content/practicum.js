// The primary 18 sessions use one project directory. FIELD contains optional extensions.
const practicums = [
 null,
 ['관절 위치를 갱신하는 C 함수','개발 PC · C','각도와 시간의 단위',
  '플랫폼 소스를 한 번만 풀고 platform 폴더에서 시작한다. mcu/src/control.c의 step_position에서 목표와 현재 위치의 차이를 구한다. 한 번에 이동할 수 있는 크기는 4 mrad/ms에 경과 시간을 곱한 값이다. 양쪽 방향 모두 목표를 지나치지 않도록 한다.',
  'python3 check.py 1',
  '처음 0에서 목표 240을 주면 20 ms 뒤에는 80이다. 목표가 50이라면 50에서 멈춘다. 목표와 관측을 따로 저장한 구조체와 이 함수를 다음 단원에서도 쓴다.'],
 ['같은 C 코드의 Cortex-M3 목적 파일','개발 PC · Arm GNU','01단원의 control.c',
  '호스트에서 시험한 함수를 대상으로 CPU와 명령어 모드를 지정해 컴파일한다. 최적화가 함수 경계를 없애지 않도록 관찰용 빌드에서는 인라인을 끈다. step_position의 세 인수가 어디에 들어오고 결과를 어떤 레지스터에 담는지 찾는다.',
  `arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -O1 -fno-inline -ffreestanding -g -c mcu/src/control.c -o control.o
arm-none-eabi-readelf -h control.o
arm-none-eabi-objdump -d --disassemble=step_position control.o`,
  'ELF 헤더의 Machine은 ARM, Type은 REL이다. 아직 리셋 주소가 정해지지 않았다. 다음에는 같은 소스에 시작 코드와 메모리 배치를 더한다.'],
 ['STM32 리셋과 첫 제어 프로그램','NUCLEO-F103RB · 베어메탈','02단원의 Arm 빌드와 메모리 지도',
  'bare/memory.ld에서 플래시와 SRAM의 끝 주소를 계산한다. bare/boot.c에서 리셋 후 .data 복사와 .bss 초기화를 찾는다. 아래 명령은 기판을 변경하지 않는다. 주소를 확인한 다음 1단계 실습서의 기록 절차로 boot.elf를 올린다.',
  `bash bare/build.sh f103
python3 mcu/tests/image.py bare
arm-none-eabi-objdump -s -j .vectors bare/build-f103/boot.elf`,
  '초기 MSP 0x20005000과 Thumb 리셋 주소를 확인한다. USART2에서 ms,target,pos와 여섯 행이 나온다. 이때 시간은 프로그램이 지정한 입력이다. 다음에는 타이머로 교체한다.'],
 ['USART2와 SysTick을 이용한 위치 제어','같은 NUCLEO · 베어메탈','03단원의 리셋 코드와 PA2·PA3',
  '같은 빌드의 uart.elf를 기록한다. SysTick은 1 ms마다 계수기를 갱신하고 주 반복문이 경과 시간을 위치 계산에 적용한다. PC가 보낸 문자열은 input_byte가 조립한다. 직렬 모니터를 닫고 아래 포트를 실제 ST-LINK 가상 포트에 맞춘 뒤 안내에 따라 리셋한다.',
  `ls -l /dev/serial/by-id/
export PORT=/dev/ttyACM0
python3 mcu/tests/probe.py --serial "$PORT"`,
  '상한을 넘는 목표에는 LIMIT, 오래된 순번에는 STALE이 돌아온다. 같은 입력과 예상 응답을 다음 단원에서 그대로 사용한다.'],
 ['같은 STM32 보드에 Zephyr 포팅','같은 NUCLEO · Zephyr 4.2.0','04단원의 핀과 명령 규약, control.c',
  '2단계 실습서에서 Zephyr 도구를 준비한다. axis_f103.dts에 USART2 핀과 속도를 지정한다. 기존 STM32 SoC 지원 위에 보드 정의를 작성하는 작업이다. 위치 계산 함수는 유지하고 SysTick과 레지스터 접근을 커널 타이머와 UART 드라이버로 바꾼다.',
  `. "$HOME/pai-west42/bin/activate"
export ZEPHYR_BASE="$HOME/pai-z42/zephyr"
west build -p always -b axis_f103 -d mcu/build-f103 mcu -- -DBOARD_ROOT="$PWD/bsp"
python3 check.py 2`,
  '최종 DTS와 ELF를 확인하고 2단계 실습서에 따라 Zephyr를 기록한다. 04단원의 probe.py를 다시 실행한다. 이제 이 기판의 펌웨어를 유지하고 상위 컴퓨터를 준비한다.'],
 ['ARM64의 초기 부팅과 U-Boot 진입','PC · QEMU ARM64 virt','05단원에서 명령을 받을 준비가 된 MCU',
  'MCU에 목표를 보낼 AP를 만든다. 3단계 실습서에서 TF-A 소스와 ARM64용 U-Boot를 준비한다. BL1과 FIP를 빌드해 가상 플래시를 구성하고 자동 부팅을 멈춘다. U-Boot에서 bdinfo로 DRAM 위치를 읽고 Ctrl+A를 누른 뒤 X로 종료한다.',
  `bash linux/chain.sh build
bash linux/chain.sh loader`,
  'BL2가 BL31과 BL33을 준비하고 U-Boot가 실행된다. 이 단계의 BL33은 U-Boot다. 다음에 적재할 리눅스 커널, 초기 파일시스템, 장치 트리의 주소를 정한다.'],
 ['ARM64 실시간 커널과 첫 사용자 프로그램','같은 ARM64 virt · Linux 6.12','06단원의 펌웨어와 RAM 적재 계획',
  '3단계 실습서에 따라 실습 전용 커널 소스를 지정한다. PREEMPT_RT와 직렬 콘솔, 장치 트리 지원을 포함한 커널 Image를 빌드한다. init.c를 정적으로 링크해 초기 파일시스템에 넣는다. 아직 장치 노드를 준비하기 전이므로 여기서는 산출물을 검사한다.',
  `export KERNEL_SRC="$HOME/src/linux-6.12"
bash linux/build.sh kernel
bash linux/build.sh root
grep -E '^CONFIG_(PREEMPT_RT|HZ|OF)=' linux/out/kernel/.config
file linux/out/init linux/out/kernel/arch/arm64/boot/Image`,
  'Image와 root.cpio가 생긴다. 드라이버 소스는 커널 빌드 때 포함했다. 실제로 장치에 연결되는 조건은 08·09단원에서 다룬다.'],
 ['동작 범위를 정의하는 장치 트리','같은 ARM64 virt · Device Tree','07단원의 커널과 초기 파일시스템',
  'linux/limit.dtso에 book-axis 노드를 작성한다. 장치 종류와 동작 범위 800 mrad를 선언한다. 직접 부팅과 펌웨어 부팅의 가상 기계 구성이 달라 각 기계에서 얻은 원본 트리에 같은 오버레이를 적용한다.',
  `bash linux/build.sh dtb
bash linux/chain.sh dtb
fdtget -t s linux/out/chain.dtb /book-axis compatible
fdtget -t u linux/out/chain.dtb /book-axis book,limit-mrad`,
  'book.dtb와 chain.dtb에서 같은 동작 범위를 읽을 수 있다. 09단원에서는 커널이 이 값을 읽어 프로그램에 제공한다.'],
 ['드라이버에서 사용자 프로그램까지','같은 ARM64 virt · 플랫폼 드라이버','08단원의 장치 속성과 커널',
  'linux/book_limit.c의 일치 표와 probe 함수, init.c의 속성 읽기 위치를 비교한다. 자동 시험은 06단원의 TF-A와 U-Boot도 거친다. 부팅 로그에서 드라이버가 장치에 연결된 줄을 찾는다.',
  `python3 check.py 3
grep -E 'BL2: Loading|U-Boot 20|Starting kernel|probe limit|READY AP|^C 1 ' linux/out/chain.log`,
  '목표 900을 요청하면 AP가 800으로 제한한다. 제어기가 실제로 어느 위치에 있는지는 다음 단계에서 MCU 응답을 함께 읽어야 알 수 있다.'],
 ['제어 주기와 통신 시간의 분리 측정','NUCLEO와 PC · 주기 측정','05단원의 Zephyr와 09단원의 AP 시간 예산',
  '한 주기 안에 무엇이 끝나야 하는지 먼저 나눈다. MCU 안에서는 타이머 사이의 간격을 사이클 단위로 재고, PC에서는 요청부터 응답까지 잰다. T 명령의 응답과 CSV를 비교한다. 04단원에서 지정한 PORT를 같은 셸에서 사용한다.',
  `python3 mcu/tests/schedule.py --serial "$PORT"
head -5 arm/out/timing.csv`,
  '같은 포트에서 C 채널은 +120, D 채널은 −120으로 수렴한다. 내부 갱신은 1 ms, 두 명령을 내리는 간격은 40 ms다. 다음에는 이 경로에 AP의 처리 시간을 더한다.'],
 ['리눅스 AP와 실물 MCU의 명령·응답 연결','ARM64 virt ↔ PC ↔ NUCLEO','09단원의 부팅 이미지와 10단원의 직렬 포트',
  '개발 PC에서 두 통신 경로를 중계한다. 첫 명령의 순번을 기준으로 PC의 요청 P, AP의 제한된 명령 C, MCU의 응답 S, AP가 돌려준 R S를 찾는다. 소프트웨어 상한과 현재 관절 위치가 언제 다른지 설명한다.',
  `python3 -m arm.single --chain --serial "$PORT" --open-loop
grep -E ',(P 1 |C 1 |S 1 |R S 1 )' arm/out/axis-uart.csv
cp arm/out/axis-uart.csv arm/out/open-loop.csv`,
  '요청 900은 800으로 제한된다. 수용 순간의 위치는 아직 0이다. 이 실험은 미리 정한 목표를 전송한다. 다음에는 MCU의 응답을 읽어 그때마다 다음 명령을 계산한다.'],
 ['관측값으로 한 관절의 다음 명령 계산','AP와 NUCLEO · 한 관절','11단원의 순번과 위치 응답',
  'arm/control.py의 feedback에 직전 관측과 목표의 차이를 반영한다. 11단원에서 살펴본 통신 경로에 이 함수를 연결한다. 이득을 0.35로 낮추고 같은 목표에 도달하기까지 필요한 표본 수를 비교한다.',
  `python3 check.py 4
python3 -m arm.single --chain --serial "$PORT" --goal 600 --gain 0.65
python3 -m arm.single --chain --serial "$PORT" --goal 600 --gain 0.35`,
  '각 실행 전 안내가 나오면 보드를 리셋한다. 정해진 40 ms 간격의 PC 모형과 실제 기록에서 응답의 차이를 찾는다. 두 축에 이 함수를 하나씩 적용하면 다음 단원의 제어기가 된다.'],
 ['두 관절로 작업 공간의 경로 만들기','같은 AP와 NUCLEO · 2축 모형','12단원의 위치 제어기',
  'arm/geometry.py의 inverse를 완성한다. 두 링크의 길이는 180 mm와 140 mm이고 팔꿈치의 영점은 1.2 rad다. 목표 좌표를 두 각도로 바꾼 뒤 하나의 직렬 포트를 통해 C와 D 명령을 차례로 보낸다.',
  `python3 check.py 5
python3 -m arm.geometry
python3 -m arm.demo --chain --serial "$PORT" --mode control`,
  'nucleo-control.csv에 목표 좌표와 두 관절 위치, 팔 끝 좌표가 저장된다. 다음에는 두 위치를 ROS 2가 해석할 수 있는 이름과 단위로 보낸다.'],
 ['관절 상태를 ROS 2로 발행하고 기록하기','개발 PC · ROS 2 Jazzy','13단원의 관절 순서와 mrad 단위',
  'ROS 2 실습은 5단계 실습서의 준비 절차를 먼저 따른다. 첫 터미널에서 관찰 노드를 실행한 뒤 두 번째 터미널에서 제어기를 시작한다. J 요청으로 같은 시각의 두 위치를 읽고, 어깨와 팔꿈치를 이름으로 구분해 mrad를 rad로 바꾼다.',
  `# 터미널 A
source /opt/ros/jazzy/setup.bash
export ROS_DOMAIN_ID=73 ROS_AUTOMATIC_DISCOVERY_RANGE=LOCALHOST
python3 -m arm.ros

# 터미널 B
source /opt/ros/jazzy/setup.bash
export ROS_DOMAIN_ID=73 ROS_AUTOMATIC_DISCOVERY_RANGE=LOCALHOST
python3 -m arm.demo --chain --serial "$PORT" --mode control --ros`,
  '관절 상태 토픽 /arm/joint_states를 구독한 쪽에서 팔 끝 좌표를 계산한다. 두 축을 함께 읽은 값은 -states.csv에 남는다. ROS 2가 준비되지 않았으면 13단원의 CSV를 15단원에 넘길 수 있다.'],
 ['관절 모형과 기판의 응답 비교','PC 모형과 같은 경로의 실행 기록','13·14단원에서 얻은 관측과 명령',
  '같은 세 작업점을 두 경로에서 재생한다. PC 모형은 40 ms마다 정확히 갱신한다. 기판의 응답은 명령을 받은 시각에 따라 달라질 수 있다. 팔 끝 도착 오차와 진행 중의 추종 오차를 나눠 비교한다.',
  `python3 -m arm.demo --mode control
python3 -m arm.inspect arm/out/nucleo-control.csv --compare arm/out/pc-control.csv --sample 48`,
  '같은 순번에서 명령과 응답이 어떻게 달라지는지 확인한다. 정해진 목표들을 반복하면 학습에 필요한 목표·관측·명령의 쌍을 얻는다.'],
 ['제어 기록에서 시연을 만들어 모델 학습','PC · Python과 AP–MCU 연결','15단원의 경로 생성기와 제어 기록',
  '각 목적지까지 이동 24회와 유지 12회를 기록한다. 시작 자세로 돌아오는 동작은 제외한다. 모델 입력으로 목표 좌표와 직전 위치를 주고 시연자가 내린 두 명령을 학습한다. 학습한 실수 가중치를 먼저 저장한다.',
  `python3 -m arm.dataset --chain --serial "$PORT"
python3 -m arm.learn --episodes arm/out/nucleo-episodes.csv --float-only`,
  '81개 시연은 2,916행이 된다. 평가용 16개 목적지는 수집 목록과 겹치지 않는다. 17단원은 같은 데이터로 가중치 저장 정밀도를 바꾼다.'],
 ['학습한 제어 모델을 ARM64에서 실행','같은 ARM64 커널과 모델용 initramfs','16단원의 시연 CSV와 실수 모델',
  'arm/learn.py에서 출력별 양자화를 구현한다. 모델의 가중치를 정수로 저장하고 C 추론 코드가 읽을 헤더를 만든다. 원래 커널과 장치 트리를 유지하고 초기 파일시스템에 추론 프로그램을 넣는다.',
  `python3 check.py 6
python3 -m arm.learn --episodes arm/out/nucleo-episodes.csv
bash arm/build.sh
python3 -m arm.demo --chain --serial "$PORT" --mode edge`,
  'ARM64의 명령과 같은 입력을 받은 PC의 명령이 일치하는지 확인한다. 정수로 저장한 것은 가중치이고 계산에는 배정밀도 실수를 사용한다.'],
 ['같은 시스템에서 기준 제어기와 학습 모델 비교','ARM64 AP와 NUCLEO · 2축 로봇 팔','01단원의 C 함수부터 17단원의 모델까지',
  '공통 경로를 선택한다. 두 모드의 펌웨어, 작업 경로와 관절 범위를 유지한다. 초기 자세에서 각각 실행한 뒤 48번째 표본의 입력과 명령, 다음 표본의 관측을 대조한다.',
  `python3 -m arm.demo --chain --serial "$PORT" --mode control
python3 -m arm.demo --chain --serial "$PORT" --mode edge
python3 -m arm.inspect arm/out/nucleo-edge.csv --compare arm/out/nucleo-control.csv --sample 48`,
  '입력·명령·응답의 순서가 맞으면 새 작업점 세 개를 정해 같은 비교를 반복한다. 작업 범위와 링크 길이를 바꿀 때 공통으로 쓸 코드와 다시 학습할 부분을 구분한다.']
];
for(let n=1;n<=18;n++){
 const [name,environment,previous,plan,commands,result]=practicums[n];
 BOOK[n].practical={name,environment,previous,plan,commands,result};
}
