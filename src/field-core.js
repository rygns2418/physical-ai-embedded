const kit=(folder,filename)=>[filename,'같은 이름으로 빈 실습 폴더에 저장한다.',KIT[folder+'/'+filename]];
const linux='Ubuntu 24.04 또는 WSL2의 Ubuntu 24.04 · 빈 실습 폴더';
const toolsArm='sudo apt update\nsudo apt install gcc-arm-none-eabi binutils-arm-none-eabi qemu-system-arm';
window.FIELD[2]={
 title:'Arm 호출 규약을 디스어셈블리로 확인하기',env:linux,aim:'네 개의 정수 인자가 레지스터에 배치되는 순간과 계산 결과를 돌려주는 시점을 찾는다. 대상은 Cortex-M3이며 목적 파일만 만든다.',
 steps:[['도구 준비','이미 설치한 패키지는 다시 설치할 필요가 없다.',toolsArm],kit('02','step.c'),['Thumb 목적 파일 만들기','다음을 터미널에서 실행한다. -c는 링크 직전까지 진행한다.',KIT['02/run.sh']],['분기와 조건부 실행 비교','최적화를 끄고 스택을 사용한 자리를 찾는다. 첫 줄에서 어떤 값이 보존되는지 비교한다.','arm-none-eabi-gcc -O0 -mcpu=cortex-m3 -mthumb -c step.c -o slow.o\narm-none-eabi-objdump -d slow.o']],
 verify:'GCC 13.2.1에서는 ELF32, ARM, REL이 나오고 add → mul.w → cmp → it → movcs → bx 순으로 이어졌다. a=3, b=4, scale=2, limit=10이면 r0에는 10이 남는다. 컴파일러가 달라지면 같은 결과를 분기 명령으로 구현할 수도 있다.',
 fix:'출력에 x86-64가 보이면 호스트 gcc로 빌드한 것이다. 컴파일러 접두사와 objdump의 대상을 모두 확인한다. 인자와 곱은 unsigned 32비트 범위 내에서 고른다.',
 link:['Arm AAPCS32 호출 규약','https://github.com/ARM-software/abi-aa/blob/main/aapcs32/aapcs32.rst']};
window.FIELD[3]={
 title:'리셋 벡터에서 첫 UART 출력까지',env:linux+' · QEMU 8.2, MPS2 AN385',aim:'작은 펌웨어의 시작 주소와 데이터 초기화를 직접 구성한다. QEMU의 MPS2 메모리 주소를 쓰는 예제다. NUCLEO에 기록하지 않는다.',
 steps:[['도구 준비','2단원의 도구를 재사용한다.',toolsArm],kit('03','map.ld'),kit('03','start.c'),['링크와 실행','코드 영역에 보관한 초깃값을 RAM에 복사한다. 표준 라이브러리가 없으므로 출력은 UART에 직접 쓴다. 마지막 대기는 3초 후 호스트가 끝낸다.',KIT['03/run.sh']],['배치 추적','심볼 주소를 읽고 벡터 첫 두 워드를 리틀 엔디언으로 복원한다. sequence 초깃값을 40으로 바꾸고 다시 빌드한다.','arm-none-eabi-nm -n demo.elf']],
 verify:'첫 번째 벡터는 0x20010000이다. 두 번째 워드의 최하위 비트는 Thumb 진입을 뜻한다. .data의 VMA는 RAM이며 LMA는 코드 쪽이다. 콘솔에 BOOT 42가 찍히고 초깃값을 바꾸면 BOOT 41이 찍힌다. timeout의 신호 15 메시지는 정상 종료 절차다.',
 fix:'UART가 비어 있으면 .vectors가 0번지에 있는지, -M mps2-an385를 썼는지 확인한다. 이 예제는 리셋과 초기 예외만 둔다. 인터럽트를 추가하기 전에 전체 벡터 표와 해당 핸들러가 필요하다.',
 link:['QEMU MPS2 보드','https://www.qemu.org/docs/master/system/arm/mps2.html']};
window.FIELD[6]={
 title:'두 경로로 U-Boot 진입하기',env:linux+' · AArch64 virt',aim:'먼저 QEMU에 U-Boot를 직접 전달해 콘솔을 확보한다. 다음에는 같은 바이너리를 BL33으로 넣어 TF-A 부트 단계를 추가한다. 두 경로 모두 U-Boot 프롬프트까지가 목표다.',
 steps:[
 ['패키지 확인','배포판이 제공하는 ARM64용 U-Boot 파일을 확인한다.','sudo apt update\nsudo apt install qemu-system-arm u-boot-qemu\ndpkg -L u-boot-qemu | grep qemu_arm64/u-boot.bin'],
 ['경로 A · 직접 실행','QEMU를 시작한 직후 Enter로 자동 부팅을 중단한다. 화면에 => 가 보이면 다음 단계로 간다.',KIT['06/run.sh']],
 ['U-Boot 콘솔','다음 명령은 U-Boot 프롬프트에서 입력한다. 출력 중 DRAM 시작 주소, 크기, fdt_blob을 기록한다. 종료는 Ctrl+A를 누른 다음 X다.','version\nbdinfo\nprintenv bootcmd'],
 ['경로 B · TF-A 빌드','아래는 확장 절차다. 빈 폴더에서 진행한다. FIP에 BL33이 포함되는지 확인하고, BL1과 FIP를 전용 실습 이미지 안에 배치한다.',`sudo apt install git make gcc build-essential gcc-aarch64-linux-gnu libssl-dev device-tree-compiler
git clone --depth 1 --branch v2.12.0 https://github.com/ARM-software/arm-trusted-firmware.git tfa
cd tfa
make -j2 CROSS_COMPILE=aarch64-linux-gnu- PLAT=qemu BL33=/usr/lib/u-boot/qemu_arm64/u-boot.bin all fip
cd build/qemu/release
python3 - <<'PY'
from pathlib import Path
bl1 = Path('bl1.bin').read_bytes()
assert len(bl1) <= 0x40000
Path('course-flash.bin').write_bytes(bl1.ljust(0x40000, b'\\0') + Path('fip.bin').read_bytes())
PY
qemu-system-aarch64 -machine virt,secure=on,virtualization=on -cpu cortex-a57 -m 1024M -nographic -monitor none -nic none -bios course-flash.bin`]],
 verify:'경로 A에서 128MiB RAM은 0x40000000부터 0x47ffffff까지다. 경로 B에서는 BL1·BL2·BL31의 실행 흔적을 찾아 앞의 콘솔과 대조한다. 표시되는 로그의 양은 펌웨어 빌드 설정에 따라 다르다. QEMU는 물리 DDR 훈련 절차를 재현하지 않는다.',
 fix:'경로 B에서 U-Boot까지 못 가면 BL33 원본 경로, FIP 존재 여부, 파일 오프셋 0x40000을 확인한다. 경로 A에서 부팅 매체를 찾지 못할 때는 재시작 후 카운트다운 중 Enter를 누른다.',
 link:['U-Boot의 QEMU용 TF-A 구성','https://docs.u-boot.org/en/latest/board/emulation/qemu-arm.html']};
window.FIELD[3].steps.push(
 ['디버깅 A · 리셋 직전에 멈추기','GDB가 없다면 Ubuntu 패키지 gdb-multiarch를 설치한다. demo.elf를 만든 폴더에서 다음 명령을 실행한다. 디버거는 로컬 루프백에서만 연결을 기다린다. -S가 있으므로 연결 전에는 UART가 조용하다.', 'qemu-system-arm -M mps2-an385 -display none -monitor none -serial stdio -kernel demo.elf -S -gdb tcp:127.0.0.1:24537'],
 ['디버깅 B · C 변수로 진입하기','다른 터미널에서 같은 폴더로 들어간다. 리셋 때의 SP와 PC를 첫 두 벡터와 비교하고 put에 진입했을 때 두 변수 값을 읽는다. 실험을 마치면 첫 터미널에서 Ctrl+C로 QEMU를 종료한다.',`gdb-multiarch -nx -q -batch demo.elf \\
  -ex 'target remote 127.0.0.1:24537' \\
  -ex 'x/2wx 0' -ex 'info registers sp pc' \\
  -ex 'break put' -ex 'continue' \\
  -ex 'print sequence' -ex 'print ticks' -ex 'detach'`]);
window.FIELD[3].verify+=' 원본을 GCC 13.2.1로 빌드했을 때 두 번째 워드가 0x27이고 첫 PC는 0x26이었다. put에서 sequence=42, ticks=1을 확인한다.';
window.FIELD[7]={
 title:'ARM64에서 직접 만든 /init 실행하기',env:linux+' · Python 3, QEMU, 인터넷 연결',aim:'기성 커널과 정적 BusyBox로 최소 initramfs를 만든다. 호스트의 파일 시스템을 게스트에 연결할 필요가 없다. 이 장은 사용자 공간 진입을 분리해 확인하는 직접 커널 부팅 실습이다.',
 steps:[['도구 준비','07 전용 폴더에서 실행한다.','sudo apt update\nsudo apt install qemu-system-arm python3 ca-certificates'],kit('07','fetch.py'),['두 파일 가져오기','Alpine 3.21의 AArch64 패키지에서 커널과 정적 실행 파일만 추출한다.','python3 fetch.py\nfile vmlinuz-virt busybox.static'],kit('07','init.py'),['첫 프로세스 확인','init.py가 만드는 /init은 게스트 전용이다. 게스트에서 로그를 남기고 종료하도록 구성했다.',KIT['07/run.sh']]],
 verify:'FIRST pid=1, aarch64, console=ttyAMA0 rdinit=/init quiet가 차례로 나온다. PID 1이 실행됐다는 사실은 압축을 풀고 스크립트 해석기까지 실행하는 데 성공했다는 증거다. /init의 FIRST를 SECOND로 고쳐 어느 산출물만 다시 만들면 되는지 확인한다.',
 fix:'패키지가 교체되어 404가 뜨면 아래 배포판에서 같은 아키텍처의 linux-virt와 busybox-static을 확인하고 해당 버전과 검증한 해시를 함께 갱신한다. 실행 오류는 /bin/sh 링크, 아키텍처, LF 줄바꿈, 실행 권한 순으로 좁힌다.',
 link:['Alpine Linux 3.21 AArch64 패키지','https://dl-cdn.alpinelinux.org/alpine/v3.21/main/aarch64/']};
window.FIELD[8]={
 title:'오버레이로 가상 카운터의 상태 바꾸기',env:linux+' · dtc 1.7',aim:'대상 노드의 경로를 지정하고 합성 전후 속성을 비교한다. 실물 보드의 DTB는 건드리지 않는다.',
 steps:[['도구 준비','원본 트리와 오버레이를 별도 파일에 둔다.','sudo apt install device-tree-compiler'],kit('08','board.dts'),kit('08','change.dts'),['컴파일하고 병합하기','원본과 합성본에서 각각 상태와 주소 범위를 읽는다.',KIT['08/run.sh']]],
 verify:'disabled, 1000 100, okay, 1000 100이 각 줄에 나온다. reg의 두 셀은 바뀌지 않는다. 이 실험으로 알 수 있는 범위는 트리의 변경까지다. 드라이버의 실제 연결은 9단원에서 확인한다.',
 fix:'change.dts만 counter@2000으로 바꾸고 다시 실행한다. 대상 경로 오류를 확인한 뒤 1000으로 되돌린다. 병합이 실패한 경우 이전 final.dtb를 새 결과로 읽지 않도록 주의한다.',
 link:['Devicetree 명세','https://devicetree-specification.readthedocs.io/en/stable/']};
window.FIELD[15]={
 title:'MuJoCo에서 시간 간격에 따른 오차 재기',env:'Python 3.11~3.13 · MuJoCo 3.3.7 · 화면 출력 불필요',aim:'마찰이 없고 수평으로만 움직이는 질량 2kg의 물체에 4N을 0.5초 동안 가한다. 해석해 x=0.25m, v=1m/s와 비교한다.',
 steps:[['독립 환경 준비','Linux에서 아래 명령을 사용한다. Windows에서는 첫 줄을 py -m venv .venv로 실행하고 이후 python은 .venv\\Scripts\\python.exe로 바꿔도 된다.', 'python3 -m venv .venv\n. .venv/bin/activate\npython -m pip install mujoco==3.3.7'],kit('15','cart.py'),['검증','초기 상태를 매번 새로 만드는 이유를 확인한다.','python cart.py']],
 verify:'간격 10ms에서는 x=0.2550m, 1ms에서는 x=0.2505m다. 두 경우 속도는 1.0000m/s다. 갱신한 속도를 곧바로 위치 적분에 쓰므로 등가속도 사례의 위치 오차는 간격에 비례한다.',
 fix:'질량을 4로 바꾼 뒤 초기 조건을 그대로 두면 속도와 변위가 절반이 된다. 두 실험에서 시간이 누적되면 MjData 생성 위치를 반복문 안으로 옮긴다.',
 link:['MuJoCo Python API','https://mujoco.readthedocs.io/en/stable/python.html']};
window.FIELD[17]={
 title:'ONNX Runtime으로 추론 비용 측정하기',env:'Python 3.11~3.13 · CPU 실행 제공자',aim:'오차와 속도로부터 명령을 구하는 2입력 선형 모델의 수치와 실행 지연을 측정한다. 세션 생성 시간과 준비 실행을 통계에서 제외한다.',
 steps:[['환경 준비','15단원과 별개인 가상 환경을 사용한다.','python3 -m venv .venv\n. .venv/bin/activate\npython -m pip install numpy==2.2.6 onnx==1.18.0 onnxruntime==1.22.1'],kit('17','edge.py'),['반복하기','입력 크기를 고정하고 여러 번 측정한다.','python edge.py']],
 verify:'첫 줄은 y=0.300이다. 0.25×2 − 0.4×0.5와 일치한다. 다음 줄의 p50, p95, p99는 µs 단위다. 이 수치는 Python 호출과 출력 생성까지 포함하며 특정 엣지 칩의 성능으로 일반화할 수 없다.',
 fix:'입력을 float64로 바꿔 타입 오류를 확인한 다음 float32로 되돌린다. 세션 생성까지 재고 싶다면 별도 타이머로 기록해 반복 실행 시간과 구분한다.',
 link:['ONNX Runtime Python','https://onnxruntime.ai/docs/get-started/with-python.html']};
