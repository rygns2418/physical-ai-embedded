// The primary 18 sessions use one project directory. FIELD contains optional extensions.
const practicums = [
 null,
 ['임베디드 C의 정수 연산과 관절 운동 모델 설계',
  '관절 각도를 정수로 표현하고, 회전 속도와 경과 시간으로 다음 위치를 계산하는 C 함수를 작성합니다. 목표가 가까우면 남은 각도만큼만 움직이도록 양방향 이동과 정지 조건을 시험합니다.',
  '개발 PC · C','PC에서 C 코드를 컴파일하고 Python 3로 결과를 검사합니다. 이 실습은 보드 없이 할 수 있습니다.',
  '로봇 팔의 관절 하나를 생각해 봅시다. 계산할 때는 각도를 밀리라디안(mrad)으로 나타냅니다. 1,000 mrad는 약 57.3°입니다. 관절이 1 ms에 최대 4 mrad씩 돌 수 있다면 20 ms 동안에는 최대 80 mrad를 움직입니다. 목표까지 50 mrad만 남았다면 그만큼만 돌면 됩니다. 어느 방향으로 움직여도 이 규칙을 지키도록 mcu/src/control.c의 step_position 함수를 완성하세요.',
  'python3 check.py 1',
  '처음 각도가 0 mrad일 때 목표를 240 mrad로 정하면 20 ms 뒤의 각도는 80 mrad입니다. 목표를 −50 mrad로 바꾸고 0에서 다시 시작하면 20 ms 뒤에는 이미 −50 mrad에서 멈춰 있습니다. 다음 실습에서는 컴파일러가 이 계산을 어떤 명령어로 바꾸는지 살펴봅니다.'],
 ['Cortex-M3 크로스 컴파일과 Arm 함수 호출 규약',
  'PC에서 STM32용 목적 파일을 만들고, 컴파일러가 C 함수를 어떤 명령어로 바꿨는지 읽습니다. 현재 각도, 목표 각도, 경과 시간을 전달하는 레지스터와 결과가 돌아오는 레지스터를 구분합니다.',
  '개발 PC · Arm GNU','실습 01에서 완성한 control.c를 사용합니다. 1단계 안내에서 Arm용 컴파일러와 명령어를 읽는 도구를 준비하세요.',
  '개발 PC와 STM32 안의 프로세서(Cortex-M3)는 알아듣는 명령어가 다릅니다. PC에서 다른 프로세서가 실행할 코드를 만드는 일을 크로스 컴파일이라고 합니다. 아래 명령은 step_position 함수의 계산이 다른 함수에 섞이지 않게 합니다. 변환한 코드를 읽고 현재 각도, 목표 각도, 경과 시간이 각각 어느 레지스터에 들어오는지 찾으세요.',
  `arm-none-eabi-gcc -mcpu=cortex-m3 -mthumb -O1 -fno-inline -ffreestanding -g -c mcu/src/control.c -o control.o
arm-none-eabi-readelf -h control.o
arm-none-eabi-objdump -d --disassemble=step_position control.o`,
  '프로세서 안의 작은 저장 공간인 r0, r1, r2에 세 입력이 순서대로 들어옵니다. 계산이 끝나면 r0에 다음 각도가 담깁니다. 파일 정보를 보면 Machine은 ARM, Type은 REL입니다. 아직 실행할 주소가 정해지지 않았으므로 다음에는 시작 코드와 메모리 배치 정보를 더합니다.'],
 ['STM32 메모리 배치와 리셋 후 초기화',
  '링커 스크립트에서 코드와 변수의 주소를 정하고, 전원을 켜면 리셋 벡터를 거쳐 초기화 코드가 실행되는 과정을 따라갑니다. 완성한 펌웨어를 보드에 올려 시간에 따른 관절 각도를 PC에서 읽습니다.',
  'NUCLEO-F103RB · 베어메탈','STM32 칩이 달린 NUCLEO-F103RB 보드와 USB 데이터 케이블을 준비하세요. 실습 02에서 사용한 컴파일러로 시작 코드와 관절 모형을 함께 빌드합니다.',
  '전원을 꺼도 코드가 남는 플래시와 실행 중에 변수를 두는 SRAM의 주소 범위를 bare/memory.ld에서 찾습니다. bare/boot.c에서 초기값이 있는 변수(.data)를 복사하고 나머지 정적 변수(.bss)를 0으로 채우는 부분을 읽으세요. 아래 명령으로 시작 주소를 확인한 뒤 1단계 안내에 따라 boot.elf를 보드에 올립니다.',
  `bash bare/build.sh f103
python3 mcu/tests/image.py bare
arm-none-eabi-objdump -s -j .vectors bare/build-f103/boot.elf`,
  '초기 스택 포인터(MSP)는 0x20005000입니다. 리셋 벡터의 마지막 비트가 1이면 Thumb 명령어로 실행합니다. USART2에서 ms,target,pos와 여섯 행의 값을 확인하세요. 이번에는 시간 값을 코드에 미리 넣었고, 다음 실습부터는 보드의 타이머로 시간을 잽니다.'],
 ['베어메탈 환경의 USART2 직렬 통신과 SysTick 타이머',
  '운영체제 없이 STM32의 레지스터를 직접 설정합니다. USART2로 PC가 보낸 목표 각도를 받고, SysTick으로 1 ms마다 시간을 세어 새 명령이 없는 동안에도 관절 위치를 갱신합니다.',
  'NUCLEO-F103RB · 베어메탈','실습 03에서 쓴 USB 케이블로 보드와 PC를 연결합니다. 보드에 내장된 ST-LINK가 두 통신 핀(PA2, PA3)의 신호를 PC의 직렬 포트로 연결해 줍니다.',
  '이전에는 목표와 시간을 코드에 미리 적었습니다. 이제 같은 빌드에서 만든 uart.elf를 보드에 올립니다. SysTick 타이머가 1 ms마다 시간을 세고, input_byte가 수신한 글자를 모아 명령 한 줄을 만듭니다. 직렬 모니터를 닫고 아래 PORT에 실제 포트 이름을 지정한 뒤 안내에 따라 보드를 리셋하세요.',
  `ls -l /dev/serial/by-id/
export PORT=/dev/ttyACM0
python3 mcu/tests/probe.py --serial "$PORT"`,
  '첫 명령 C 1 1200은 관절 C에 1번 명령으로 1,200 mrad를 요청합니다. 보드의 한도는 1,000 mrad이므로 응답에 LIMIT가 붙습니다. 같은 순번을 다시 쓰면 STALE로 거부합니다. 다음에는 통신과 시간 측정을 운영체제에 맡긴 뒤 이 두 응답을 다시 확인합니다.'],
 ['Zephyr 보드 포팅과 UART 드라이버·커널 타이머 연동',
  '보드 포팅에 필요한 핀과 클록 설정을 Zephyr의 장치 트리에 기술합니다. 명령은 UART 드라이버로 받고, 1 ms마다 커널 타이머로 관절 위치를 갱신합니다. 같은 명령을 보내 베어메탈 펌웨어와 응답을 비교합니다.',
  'NUCLEO-F103RB · Zephyr 4.2.0','실습 04에서 쓰던 NUCLEO-F103RB 보드와 통신 시험 프로그램 probe.py를 그대로 사용하세요. 2단계 안내에서 Zephyr 개발 도구를 준비합니다.',
  '실습 04에서 사용한 STM32F103 칩은 Zephyr가 이미 지원합니다. 이 칩을 탑재한 보드의 배선과 클록 구성을 실시간 운영체제(RTOS)에 알려 주는 일이 이번 보드 포팅의 핵심입니다. 제공된 axis_f103 보드 정의에서 Kconfig가 선택한 칩을 확인합니다. axis_f103.dts의 USART2 항목에 송신 핀 PA2와 수신 핀 PA3, 통신 속도 115200 baud를 지정하세요. mcu/src/main.c에서 UART 드라이버가 문자를 읽는 부분과 커널 타이머가 on_tick을 호출하는 주기를 찾으세요.',
  `. "$HOME/pai-west42/bin/activate"
export ZEPHYR_BASE="$HOME/pai-z42/zephyr"
west build -p always -b axis_f103 -d mcu/build-f103 mcu -- -DBOARD_ROOT="$PWD/bsp"
python3 check.py 2`,
  '빌드한 뒤 최종 장치 설정(zephyr.dts)에 두 핀이 반영됐는지 확인합니다. 2단계 안내에 따라 펌웨어를 보드에 올리고 실습 04의 probe.py를 다시 실행하세요. 같은 제한과 중복 처리 규칙이 적용된다면 이제 이 보드에 명령을 보낼 리눅스 컴퓨터를 준비할 차례입니다.'],
 ['TF-A와 U-Boot를 거치는 ARM64 부팅 과정',
  'QEMU에서 64비트 Arm 보드가 초기 펌웨어 TF-A를 거쳐 U-Boot를 실행하는 과정을 추적합니다. 부트로더에서 사용 가능한 메모리를 확인해 커널과 장치 정보, 초기 파일시스템을 놓을 주소를 정합니다.',
  'PC · QEMU ARM64 virt','실습 05에서 만든 펌웨어는 STM32에 그대로 둡니다. 실습 06부터 09까지는 개발 PC에서 작업합니다. 3단계 안내를 따라 가상 컴퓨터를 실행할 QEMU를 준비하세요.',
  '부트로더는 운영체제가 시작할 준비를 하고 커널을 메모리에 불러오는 프로그램입니다. 첫 명령으로 가상 보드용 초기 펌웨어(TF-A)를 빌드합니다. 이때 Ubuntu 패키지로 설치한 U-Boot 실행 파일을 부팅 이미지에 포함합니다. 두 번째 명령으로 가상 보드를 켜고 U-Boot가 자동 부팅을 시작하기 전에 Enter를 누르세요. 명령창에 bdinfo를 입력합니다. 메모리의 시작 주소와 크기를 적고 Ctrl+A를 누른 뒤 X로 종료합니다.',
  `bash linux/chain.sh build
bash linux/chain.sh loader`,
  '시작 코드 BL1에서 다음 단계인 BL2로 넘어가면 BL2가 패키지(FIP)에서 두 프로그램을 불러옵니다. 이 구성에서는 실행 환경을 준비하는 BL31과 U-Boot에 해당하는 BL33입니다. 부팅 로그에서 이 순서를 찾고 커널과 초기 파일시스템, 장치 정보가 서로 겹치지 않게 주소를 정하세요.'],
 ['PREEMPT_RT 리눅스 커널과 초기 파일시스템 빌드',
  '우선순위가 높은 제어 작업의 대기 시간을 줄이기 위해 ARM64 커널에 실시간 선점 기능을 켭니다. 부팅 직후 첫 프로그램을 실행할 수 있도록 초기 파일시스템인 initramfs를 만듭니다.',
  'QEMU ARM64 virt · Linux 6.12','실습 06에서 쓴 가상 컴퓨터와 부팅 파일을 유지합니다. 실습에 쓸 리눅스 소스의 실제 위치를 아래 KERNEL_SRC에 지정하세요.',
  '커널은 프로세서 시간과 메모리, 장치 사용을 관리하는 운영체제의 핵심입니다. 우선순위가 높은 작업이 실행을 기다리는 구간을 줄이도록 PREEMPT_RT를 켭니다. 부팅 메시지를 읽을 직렬 콘솔과 장치 트리 지원도 포함해 커널을 빌드하세요. 첫 프로그램인 init.c는 다른 라이브러리 파일 없이도 시작할 수 있게 정적으로 링크하고 초기 파일시스템에 넣습니다.',
  `export KERNEL_SRC="$HOME/src/linux-6.12"
bash linux/build.sh kernel
bash linux/build.sh root
grep -E '^CONFIG_(PREEMPT_RT|HZ|OF)=' linux/out/kernel/.config
file linux/out/init linux/out/kernel/arch/arm64/boot/Image`,
  'Image는 커널 파일이고 root.cpio는 첫 프로그램이 들어 있는 초기 파일시스템입니다. 두 파일을 가상 컴퓨터에 넘기면 커널이 메모리에 파일시스템을 풀어 첫 프로그램을 실행할 수 있습니다. 다음에는 이 커널에 관절 정보를 전달합니다.'],
 ['디바이스 트리 오버레이를 이용한 장치 설정',
  '커널을 다시 빌드하지 않고도 로봇마다 회전 범위를 다르게 적용하도록 장치 정보를 분리합니다. 기존 장치 트리에 관절의 허용 범위 ±800 mrad를 덧붙이고 부팅에 사용할 파일에서 값을 확인합니다.',
  'QEMU ARM64 virt · 장치 트리','실습 07에서 만든 커널과 초기 파일시스템을 사용합니다. 실습 06의 U-Boot를 거치는 경우와 커널을 바로 실행하는 경우를 모두 준비합니다.',
  '장치 트리는 보드에 어떤 장치가 있고 어떤 설정이 필요한지 커널에 알려 주는 문서입니다. linux/limit.dtso에 관절을 뜻하는 book-axis 항목을 만들고, 영점에서 양쪽으로 800 mrad까지 회전할 수 있다고 적으세요. 두 부팅 방식이 만든 원본 트리는 다르므로 같은 설정을 두 트리에 각각 덧붙입니다.',
  `bash linux/build.sh dtb
bash linux/chain.sh dtb
fdtget -t s linux/out/chain.dtb /book-axis compatible
fdtget -t u linux/out/chain.dtb /book-axis book,limit-mrad`,
  '커널이 읽을 수 있는 형식으로 변환한 book.dtb와 chain.dtb에서 book,limit-mrad 값이 모두 800인지 확인하세요. 다음에는 드라이버와 사용자 프로그램이 이 값을 실제 명령에 반영하도록 연결합니다.'],
 ['리눅스 플랫폼 드라이버와 sysfs를 통한 설정 전달',
  '드라이버는 장치 트리에서 각도 한도를 읽고, 사용자 프로그램은 커널이 장치 정보를 파일로 제공하는 sysfs에서 이 값을 읽습니다. 부팅 기록과 명령을 대조해 요청한 900 mrad가 어디서 800 mrad로 바뀌는지 찾습니다.',
  'QEMU ARM64 virt · 플랫폼 드라이버','실습 08의 장치 트리 두 개와 실습 07에서 드라이버를 포함해 만든 커널을 사용합니다.',
  '커널은 장치 트리에 적힌 장치 종류를 보고 담당 드라이버를 고릅니다. linux/book_limit.c에서 장치 이름을 대조하는 표와 설정을 읽는 probe 함수를 찾으세요. 이어서 사용자 프로그램 init.c가 이 값을 어디서 가져오는지 읽습니다. 아래 시험은 U-Boot를 거쳐 커널을 실행합니다. 로그에서 드라이버가 인식한 각도 제한과 실제로 보낼 명령을 대조하세요.',
  `python3 check.py 3
grep -E 'BL2: Loading|U-Boot 20|Starting kernel|probe limit|READY AP|^C 1 ' linux/out/chain.log`,
  '900 mrad를 요청해도 리눅스 프로그램은 800 mrad로 낮춰 보냅니다. 실습 04의 STM32 자체 한도는 1,000 mrad이고, 여기서는 이 로봇에 맞춰 리눅스 쪽에서 더 좁은 범위를 적용했습니다. 800 mrad는 보낼 목표입니다. 관절이 어디까지 움직였는지는 STM32에 물어봐야 합니다.'],
 ['MCU 제어 주기와 직렬 통신 왕복 지연 측정',
  'STM32의 1 ms 계산 주기와 PC가 명령을 보내는 간격, 응답을 기다리는 시간은 서로 다른 값입니다. 보드의 타이머 기록과 PC의 송수신 기록에서 세 시간을 구분합니다.',
  'NUCLEO와 PC · 주기 측정','실습 05의 Zephyr 펌웨어를 보드에서 실행하세요. USB를 다시 연결했다면 실습 04에서 쓰던 포트 이름이 여전히 맞는지 확인합니다.',
  '보드가 1 ms마다 각도를 계산하면 PC도 1 ms 안에 응답을 받을 수 있을까요? 두 관절에 각각 +120 mrad와 −120 mrad를 요청합니다. T 명령으로 보드에서 타이머가 울린 간격을 읽고, PC에서는 요청을 보낸 순간부터 응답을 읽은 순간까지 잽니다.',
  `python3 mcu/tests/schedule.py --serial "$PORT"
head -5 arm/out/timing.csv`,
  '보드는 1 ms마다 각도를 계산하지만 PC는 같은 관절에 약 40 ms 간격으로 명령을 보냅니다. 통신 왕복 시간은 또 다른 값입니다. timing.csv의 rtt_ms 열에서 가장 오래 걸린 요청을 찾으세요. 다음에는 명령이 리눅스를 거치면서 어떤 처리가 추가되는지 봅니다.'],
 ['리눅스와 STM32 간 명령·응답 프로토콜 분석',
  'PC에서 900 mrad를 요청했는데 보드가 보낸 응답에는 800과 0이 찍힙니다. 리눅스와 STM32를 오간 메시지를 순번으로 연결해 새 목표 각도와 명령을 받은 순간의 각도를 구분합니다.',
  'ARM64 virt ↔ PC ↔ NUCLEO','실습 09의 리눅스 부팅 파일과 실습 10의 직렬 포트를 준비하세요. PC가 가상 컴퓨터와 USB로 연결한 STM32 사이에서 메시지를 전달합니다.',
  '먼저 보드의 응답과 무관하게 정해 둔 목표를 보냅니다. PC의 첫 요청 P 1 900에서 1은 순번, 900은 목표 각도입니다. 기록에서 같은 순번을 따라 리눅스가 보낸 명령(C), STM32의 응답(S), 리눅스가 PC로 돌려준 응답(R S)을 찾으세요.',
  `python3 -m arm.single --chain --serial "$PORT" --open-loop
grep -E ',(P 1 |C 1 |S 1 |R S 1 )' arm/out/axis-uart.csv
cp arm/out/axis-uart.csv arm/out/open-loop.csv`,
  '요청한 900 mrad는 리눅스를 거쳐 800 mrad가 됩니다. 처음 정지한 보드의 응답 S 1 800 0에서 800은 받아들인 목표, 0은 명령을 받은 순간의 각도입니다. 다음에는 이 마지막 각도를 보고 새 명령을 정합니다.'],
 ['단일 관절의 비례 위치 제어와 이득 조정',
  '목표에서 현재 각도를 뺀 오차의 일정 비율만큼 다음 명령을 조정합니다. 이 비율을 뜻하는 비례 이득을 0.35와 0.65로 바꾸고, 같은 횟수만큼 명령을 보낸 뒤 목표까지 남은 각도를 비교합니다.',
  'ARM64 리눅스와 NUCLEO · 관절 한 개','실습 11에서 읽은 응답 중 현재 각도만 골라 다음 계산에 사용합니다. 목표를 한 번에 보냈던 때와 움직임을 비교해 보세요.',
  '목표가 600 mrad이고 직전에 읽은 각도가 160 mrad라면 440 mrad가 남았습니다. 남은 차이의 65%만 반영하면 다음에 보낼 각도는 160 + 0.65 × 440 = 446 mrad입니다. 이 계산을 arm/control.py의 feedback에 구현하세요. 실행할 때마다 안내에 따라 보드를 리셋하고 반영 비율(이득)을 0.65와 0.35로 바꿔 봅니다.',
  `python3 check.py 4
python3 -m arm.single --chain --serial "$PORT" --goal 600 --gain 0.65
python3 -m arm.single --chain --serial "$PORT" --goal 600 --gain 0.35`,
  '40 ms마다 명령을 보내는 PC 모형에서 16번째 응답은 이득이 0.65일 때 600 mrad, 0.35일 때 579 mrad입니다. 두 실행의 중간 각도도 비교하세요. 보드에서 값이 달라졌다면 응답 시각을 함께 읽습니다. 다음에는 같은 제어기를 관절 두 개에 각각 적용합니다.'],
 ['2축 로봇 팔의 순기구학과 역기구학',
  '길이가 180 mm와 140 mm인 두 마디로 목표점에 닿도록 어깨와 팔꿈치의 각도를 구합니다. 보드가 돌려준 각도를 다시 좌표로 바꿔 팔 끝의 위치를 목표점과 비교합니다.',
  'ARM64 리눅스와 NUCLEO · 2축 로봇 팔','실습 12에서는 각도를 직접 정했습니다. 여기서는 팔 끝이 닿을 점을 지정하고, 두 관절에 줄 목표 각도를 계산합니다.',
  '어깨에서 팔꿈치까지는 180 mm, 팔꿈치에서 팔 끝까지는 140 mm입니다. 목표 좌표에서 두 각도를 거꾸로 구하는 역기구학을 arm/geometry.py의 inverse 함수로 구현하세요. 팔꿈치는 눈금이 0일 때 이미 1.2 rad만큼 굽어 있습니다. 이 기준을 뺀 각도를 써야 합니다. 구한 두 각도를 C와 D 명령으로 보냅니다.',
  `python3 check.py 5
python3 -m arm.geometry
python3 -m arm.demo --chain --serial "$PORT" --mode control`,
  '첫 목적지 (260, 60) mm에 필요한 두 각도는 기준점에서 각각 −280 mrad와 −20 mrad입니다. 두 각도를 다시 좌표로 바꾸면 약 (260.02, 59.92) mm입니다. 정수로 반올림해 생긴 차이입니다. nucleo-control.csv에서 이동 중 팔 끝의 위치도 찾아보세요.'],
 ['ROS 2 JointState 메시지의 발행과 구독',
  '움직이는 팔의 두 관절을 서로 다른 시각에 읽으면 실제로 없던 자세가 나올 수 있습니다. 보드에서 동시에 읽은 두 각도를 ROS 2의 JointState 메시지 하나에 담아 관찰 프로그램으로 보냅니다.',
  '개발 PC · ROS 2 Jazzy','실습 13의 제어기를 사용합니다. 5단계 안내에서 로봇 프로그램 사이의 메시지 전달을 맡는 ROS 2를 준비하고 터미널 두 개를 여세요.',
  '어깨가 움직이는 도중에 팔꿈치를 나중에 읽으면 실제로 없었던 자세가 만들어질 수 있습니다. 터미널 A에서는 관찰 프로그램을 먼저 실행하고, B에서는 제어기를 시작하세요. J 명령으로 같은 순간의 두 각도를 읽고 관절 이름을 붙인 뒤, 1,000으로 나눠 단위를 mrad에서 rad로 바꿔 보냅니다.',
  `# 터미널 A
source /opt/ros/jazzy/setup.bash
export ROS_DOMAIN_ID=73 ROS_AUTOMATIC_DISCOVERY_RANGE=LOCALHOST
python3 -m arm.ros

# 터미널 B
source /opt/ros/jazzy/setup.bash
export ROS_DOMAIN_ID=73 ROS_AUTOMATIC_DISCOVERY_RANGE=LOCALHOST
python3 -m arm.demo --chain --serial "$PORT" --mode control --ros`,
  '관찰 프로그램은 /arm/joint_states라는 통신 채널(토픽)에서 두 각도를 받아 팔 끝의 위치를 계산합니다. 제어 프로그램이 따로 저장한 nucleo-control-states.csv에서 두 각도와 보드 시각을 확인하세요. 다음 비교에는 실습 13에서 만든 nucleo-control.csv를 사용합니다.'],
 ['PC 시뮬레이션과 STM32 실행 기록의 궤적 오차 분석',
  '팔 끝이 세 지점에 정확히 멈춰도 점 사이에서는 계획한 경로를 벗어날 수 있습니다. PC와 STM32에서 같은 경로를 실행해 이동 중 최대 오차와 도착 오차를 따로 구합니다.',
  '개발 PC · 시뮬레이션과 보드 실행 기록','실습 13에서 저장한 nucleo-control.csv가 필요합니다. 실습 14의 ROS 2 메시지는 두 관절을 같은 순간에 읽었는지 살펴볼 때 참고합니다.',
  'PC 모형은 40 ms마다 정확히 각도를 계산하지만 보드에서는 명령이 도착하는 시각이 달라질 수 있습니다. 두 환경에서 같은 세 지점을 거치게 합니다. 아래 명령으로 A와 B의 중간 지점인 (235, 120) mm를 목표로 한 48번째 기록을 찾아 팔 끝이 실제로 어디까지 따라왔는지 비교하세요.',
  `python3 -m arm.demo --mode control
python3 -m arm.inspect arm/out/nucleo-control.csv --compare arm/out/pc-control.csv --sample 48`,
  '도착할 때의 오차(end_errors_mm)만 작고 이동 중 최대 오차(peak_tracking_mm)가 크다면, 점에 멈춰 사진을 찍는 일에는 쓸 수 있어도 선을 따라 그리는 일에는 오차가 클 수 있습니다. 두 작업에서 어떤 수치를 먼저 볼지 정해 보세요.'],
 ['시연 데이터 수집과 로봇 제어기의 행동 복제',
  '81개 목적지까지 팔을 움직이며 목표 좌표, 직전 관절 각도, 제어기가 보낸 명령을 기록합니다. 두 관절에 보낼 명령을 예측하도록 회귀 모델을 학습시키고, 따로 남긴 16개 지점에서 예측 오차를 구합니다.',
  '개발 PC · Python, ARM64 리눅스와 NUCLEO','실습 15와 같은 방식으로 경로를 만듭니다. 이번에는 학습에 쓸 목적지 81개와 처음 가 보는 곳에서의 성능을 평가할 목적지 16개를 미리 나눕니다.',
  '제어기가 하는 일을 보고 그대로 배우는 방법을 모방 학습이라고 합니다. 한 행에 목표 좌표와 직전 두 각도를 입력으로, 제어기가 두 관절에 보낸 명령을 정답으로 적습니다. 한 지점으로 이동하면서 24번, 그 지점을 유지하면서 12번 기록합니다. 출발 자세로 돌아오는 구간은 빼고 학습시킵니다.',
  `python3 -m arm.dataset --chain --serial "$PORT"
python3 -m arm.learn --episodes arm/out/nucleo-episodes.csv --float-only`,
  '81 × 36 = 2,916행이 모입니다. 한 경로에서 이웃한 두 행은 자세가 거의 같습니다. 행 단위로 뒤섞어 평가하면 이미 본 경로에서의 성능을 재게 되므로, 따로 남긴 16개 목적지를 사용합니다. 다음에는 이 모델을 리눅스 컴퓨터로 옮깁니다.'],
 ['모델 가중치의 INT8 양자화와 ARM64 추론',
  '가중치를 8비트 정수로 저장해 ARM64 리눅스로 옮기고, C 프로그램에서 실수로 복원해 명령을 계산합니다. PC와 ARM64에 같은 목표 좌표와 관절 각도를 주고 결과를 대조합니다.',
  'ARM64 리눅스 · 모델 추론 프로그램','실습 16에서 수집한 nucleo-episodes.csv와 실습 07의 리눅스 커널을 사용합니다. 모델이 다음 명령을 계산하는 과정을 추론이라고 합니다.',
  '모델에서 각 입력이 결과에 얼마나 영향을 줄지 정하는 수가 가중치입니다. arm/learn.py에서 두 관절별로 가중치를 정수로 바꾸는 양자화 코드를 완성하세요. 변환한 값과 원래 크기를 복원할 비율을 C 헤더 파일에 넣습니다. 이 파일로 추론 프로그램을 빌드해 초기 파일시스템에 담습니다.',
  `python3 check.py 6
python3 -m arm.learn --episodes arm/out/nucleo-episodes.csv
bash arm/build.sh
python3 -m arm.demo --chain --serial "$PORT" --mode edge`,
  'ARM64_matches는 같은 입력에 대해 ARM64와 PC가 같은 명령을 계산한 횟수입니다. 두 쪽 모두 정수로 저장한 가중치를 복원해 실수로 계산합니다. 두 계산이 일치해도 팔이 원하는 경로를 따라갈지는 실제로 명령을 보내 봐야 알 수 있습니다.'],
 ['기존 제어기와 학습 모델의 폐루프 성능 비교',
  '한 번의 명령이 바뀌면 다음에 모델이 입력받을 관절 각도도 달라집니다. 같은 자세에서 세 지점을 지나는 동안 두 방식의 명령이 달라진 시점을 찾아 이후의 경로와 도착 오차를 비교합니다.',
  'ARM64 AP와 NUCLEO · 2축 로봇 팔','실습 13의 제어 프로그램과 실습 17의 모델을 준비하세요. 실습 15에서 사용한 두 오차를 다시 비교합니다.',
  '같은 세 지점을 직접 만든 제어기와 학습한 모델로 한 번씩 찾아갑니다. 보드의 펌웨어와 관절의 회전 범위는 그대로 둡니다. 아래 명령으로 48번째 입력과 명령을 비교하고, 각 방식이 돌려받은 관절 각도가 49번째 입력에 어떻게 쓰였는지 확인하세요.',
  `python3 -m arm.demo --chain --serial "$PORT" --mode control
python3 -m arm.demo --chain --serial "$PORT" --mode edge
python3 -m arm.inspect arm/out/nucleo-edge.csv --compare arm/out/nucleo-control.csv --sample 48`,
  '제공한 가상 보드 기록에서 48번째 목표는 두 방식 모두 (235, 120) mm입니다. 기존 제어기가 읽은 두 각도는 (−111, 18) mrad, 모델이 읽은 값은 (−111, 21) mrad입니다. 이 차이가 다음 명령과 최종 오차에 어떤 영향을 주는지 따라가세요. 마지막으로 직접 고른 세 지점에서 같은 비교를 반복합니다.']
];
for(let n=1;n<=18;n++){
 const [name,summary,environment,previous,plan,commands,result]=practicums[n];
 BOOK[n].practical={name,summary,environment,previous,plan,commands,result};
}
