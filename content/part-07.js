window.BOOK[7] = {
  title:'임베디드 리눅스',
  intro:'빌드 PC에서 만든 프로그램 한 개가 ARM 보드의 첫 프로세스가 되기까지 파일의 이동 경로를 추적한다. 마지막에는 같은 제품 요구 사항을 Buildroot와 Yocto에서 각각 어떻게 표현하는지 비교한다.',
  refs:[
    ['Linux · AArch64 부팅 규약','https://docs.kernel.org/arch/arm64/booting.html'],
    ['Linux · rootfs와 initramfs','https://docs.kernel.org/filesystems/ramfs-rootfs-initramfs.html'],
    ['Buildroot · 사용자 설명서','https://buildroot.org/downloads/manual/manual.html'],
    ['Yocto · Scarthgap 시작 안내','https://docs.yoctoproject.org/5.0.4/brief-yoctoprojectqs/index.html'],
    ['Bootlin · 임베디드 리눅스 실습서','https://bootlin.com/training/embedded-linux/']
  ],
  lessons:[
  {
    title:'크로스 컴파일과 ABI',
    goal:'실행 파일의 헤더와 로더 경로를 대조해 프로그램이 시작되지 않는 두 원인을 구별한다.',
    theory:[
      ['두 컴퓨터의 역할','로봇용 컴퓨터에 컴파일러를 모두 설치할 필요는 없다. x86-64 PC에서 실행되는 크로스 컴파일러가 AArch64 명령을 담은 파일을 만들 수 있다. 이때 빌드에 쓰는 프로그램은 PC에서 실행되고, 링크할 라이브러리와 헤더는 대상 장치의 환경에 맞아야 한다. 대상 환경의 디렉터리를 한곳에 모아 참조하는 기준 경로를 `sysroot`라고 한다.'],
      ['명령어 다음에 맞춰야 할 약속','응용 프로그램 바이너리 인터페이스(ABI)는 함수를 호출할 때 인수를 어디에 놓고 어떤 레지스터를 보존하는지 등을 정한다. 같은 CPU를 위한 빌드라도 호출 규약이나 사용자 공간 라이브러리가 다르면 함께 쓸 수 없다. 리눅스의 실행 파일 형식인 ELF에는 아키텍처와 바이트 순서를 식별할 수 있는 헤더가 있다.'],
      ['파일이 존재하는데 실행되지 않을 때','일반적인 동적 실행 파일에는 공유 라이브러리를 불러올 인터프리터의 절대 경로가 들어 있다. 커널이 이 로더를 열지 못하면 실행 파일 자체가 존재해도 파일을 찾을 수 없다고 보고할 수 있다. `readelf -h`로 기종을, `readelf -l`로 인터프리터를 먼저 확인하면 두 문제를 분리할 수 있다.']
    ],
    example:'64비트 리틀엔디언 ELF의 18번 오프셋에서 두 바이트가 b7 00이면 기종 번호는 0x00b7 = 183(AArch64)이다. 3e 00이면 62(x86-64)다. 앞의 64비트 조건만 보면 둘을 구별할 수 없다.',
    lab:{
      title:'ELF 식별자와 로더 목록 대조',
      task:'실험용 ELF 헤더 앞부분을 합성한다. 기종 확인을 통과한 경우에만 별도로 추출했다고 가정한 로더 경로를 대조한다.',
      code:`import struct
loader = "/lib/ld-linux-aarch64.so.1"
for machine, files in [(62, set()), (183, set()), (183, {loader})]:
    header = bytearray(20)
    header[:6] = bytes([127, 69, 76, 70, 2, 1])
    struct.pack_into("<H", header, 18, machine)
    arch, = struct.unpack_from("<H", header, 18)
    if arch != 183:
        result = "wrong-arch"
    elif loader not in files:
        result = "no-loader"
    else:
        result = "header-and-loader-ok"
    print(arch, result)`,
      output:`62 wrong-arch
183 no-loader
183 header-and-loader-ok`,
      change:'첫 번째 입력의 기종 번호를 183으로 바꾸면 첫 결과도 no-loader가 된다. 마지막 결과는 공유 라이브러리까지 확인한 상태를 뜻하지 않는다.',
      debug:'읽는 쪽의 <H를 >H로 바꾸면 183이 46848로 해석된다. 식별자의 여섯 번째 바이트가 1이면 리틀엔디언으로 읽도록 복구한다.'
    },
    quiz:['AArch64용 동적 실행 파일의 절대 경로가 존재하고 기종도 일치하지만 execve 자체가 ENOENT를 반환했다. 우선 대조할 것은?',['빌드 PC의 PATH에 등록한 컴파일러','ELF가 지정한 인터프리터의 대상 보드 경로','실행 파일의 디버그 심벌 유무','앱 안에서 여는 설정 파일 경로'],1,'커널은 동적 실행 파일을 시작할 때 지정된 로더를 연다. 대상 루트 안에서 그 경로와 심볼릭 링크의 목적지를 확인한다. 앱의 설정 파일은 프로그램이 시작된 뒤에 사용한다.'],
    challenge:['정적 링크한 진단 도구는 실행되는데 동적 링크한 앱만 실패한다. 어떤 증거를 더 모아야 할까?','두 ELF의 기종과 ABI를 확인한 뒤 앱의 PT_INTERP와 대상 파일 트리를 대조한다. 로더가 존재하면 readelf -d의 NEEDED 항목과 라이브러리 버전을 비교한다.']
  },
  {
    title:'커널 설정과 Image',
    goal:'부팅 초기에 필요한 드라이버의 위치를 결정하고 커널 산출물별 용도를 구분한다.',
    theory:[
      ['설정에서 목적 파일까지','커널 소스에는 다양한 기종의 코드가 함께 들어 있다. `defconfig`로 출발 설정을 만들고, Kconfig가 제공하는 선택지와 의존 조건을 따라 최종 `.config`를 만든다. Kbuild는 이 값으로 어떤 목적 파일을 커널에 링크하고 어떤 코드를 별도 모듈로 만들지 결정한다. 메뉴에서 요청한 값과 실제 저장된 값이 같은지 확인해야 한다.'],
      ['같은 빌드에서 나온 서로 다른 파일','ARM64 빌드에서 `vmlinux`는 심벌을 조사할 수 있는 ELF 파일이고 `arch/arm64/boot/Image`는 부트로더에 전달할 수 있는 커널 이미지다. 별도로 생성된 장치 트리와 모듈도 같은 빌드 기록에 묶어 둔다. 디버거가 다른 빌드의 심벌을 읽으면 주소가 같은 듯 보여도 엉뚱한 소스 줄을 가리킬 수 있다.'],
      ['부트스트랩 의존성','세 상태를 지원하는 옵션에서 y는 내장, m은 별도 모듈, n은 제외를 뜻한다. 루트 디스크를 읽어야 해당 디스크의 드라이버를 얻을 수 있는 구성은 순환 의존성을 만든다. 드라이버를 내장하거나, 초기 RAM 파일시스템에 모듈과 의존 모듈을 담고 필요한 시점에 먼저 적재하면 순환을 끊을 수 있다.']
    ],
    example:'가상 디스크에서 ext4 루트를 열려면 예컨대 PCI 전송 계층, virtio 블록 장치, ext4를 모두 사용할 수 있어야 한다. 세 가지 중 ext4 하나만 루트 디스크에 모듈로 두어도 초기 단계에서 경로가 끊어진다.',
    lab:{
      title:'루트 마운트 이전에 쓸 수 있는 드라이버 찾기',
      task:'기타 의존성은 충족되었다고 가정한다. 각 설정에서 내장 기능과 초기 RAM에서 적재한 모듈의 합집합을 구한다.',
      code:`config = {"transport":"y", "block":"m", "ext4":"m"}
needed = set(config)
for early in [set(), {"block"}, {"block", "ext4"}]:
    ready = {k for k, v in config.items()
             if v == "y" or (v == "m" and k in early)}
    missing = sorted(needed - ready)
    print(",".join(missing) if missing else "mount-ready")`,
      output:`block,ext4
ext4
mount-ready`,
      change:'ext4를 y로 바꾸면 두 번째 경우부터 mount-ready가 출력된다. 초기 RAM에 넣어야 하는 항목이 줄어든다.',
      debug:'block을 n으로 두면 마지막에도 block이 남는다. 구성에서 빠진 기능은 파일 이름을 목록에 추가해도 생기지 않는다. 설정과 빌드 산출물을 함께 다시 확인한다.'
    },
    quiz:['초기 RAM 파일시스템 없이 루트 디스크에서 직접 부팅할 때 필요한 설정은?',['모든 드라이버를 m으로 설정','디스크 드라이버만 내장하고 파일시스템은 제외','디스크와 루트 파일시스템까지 필요한 경로를 내장','루트 디스크에 vmlinux 복사'],2,'첫 마운트보다 먼저 필요한 경로를 커널이 자체적으로 사용할 수 있어야 한다.'],
    challenge:['Image는 바꿨지만 모듈 디렉터리는 그대로 남겼다. 어떤 문제가 생기며 어떤 정보를 보관해야 할까?','모듈의 커널 릴리스나 심벌 버전이 실행 중인 커널과 달라 적재가 거부될 수 있다. 소스 리비전, .config, 빌드 도구 버전과 같은 빌드의 이미지·모듈·심벌을 함께 관리한다.']
  },
  {
    title:'초기 RAM 파일시스템과 PID 1',
    goal:'커널이 초기 사용자 공간으로 제어를 넘기려면 어떤 파일과 실행 조건이 필요한지 설명한다.',
    theory:[
      ['빈 메모리에 디렉터리가 생기는 과정','initramfs는 초기 파일들을 cpio 형식으로 모은 아카이브다. 커널에 포함하거나 부트로더가 별도 파일로 넘길 수 있으며 커널이 초기 루트에 풀어 놓는다. 이 구조 덕분에 실제 저장장치를 열기 전에도 사용자 공간에서 모듈을 적재하고 장치를 기다릴 수 있다.'],
      ['첫 프로그램의 실행 조건','초기 루트에 실행 가능한 `/init`이 있으면 커널은 보통 이를 첫 사용자 프로그램으로 시도한다. 셸 스크립트라면 실행 권한 외에 첫 줄이 가리키는 셸도 있어야 한다. 그 셸이 동적 실행 파일이면 로더와 공유 라이브러리까지 필요하다. 실습에서 정적으로 링크한 BusyBox를 쓰는 이유가 여기에 있다.'],
      ['프로세스 번호 1의 수명','초기 프로세스는 시스템 수명 동안 계속 남거나 다른 초기화 프로그램으로 자신을 교체한다. 실제 루트 파일시스템을 마운트하고 `switch_root`로 전환한 뒤 새 초기화 프로그램을 실행하는 방식이 대표적이다. 셸 스크립트가 마지막 명령을 마치고 그대로 종료되면 PID 1을 잃게 되므로 일반 스크립트처럼 끝내지 않는다.']
    ],
    example:'`/init`이 #!/bin/sh로 시작하고 /bin/sh가 /bin/busybox로 연결되면, 스크립트와 링크를 모두 넣어도 링크 대상이 빠지면 실행이 막힌다. 파일 개수보다 세 경로가 실제로 이어지는지가 중요하다.',
    lab:{
      title:'가상 initramfs 내용물 검사',
      task:'셸은 정적 실행 파일이고 /bin/sh는 같은 디렉터리의 busybox를 가리키는 링크다. 스크립트의 실행 비트와 인터프리터 링크를 확인하고 줄바꿈 방식도 비교한다.',
      code:`from posixpath import dirname, join, normpath
def check(mode, files, line="#!/bin/sh"):
    if not mode & 0o111:
        return "init-not-executable"
    shell = line[2:]
    target = files.get(shell)
    if not target:
        return "missing-interpreter"
    path = normpath(join(dirname(shell), target))
    if path not in files:
        return "missing-interpreter"
    return "ready"
tree = {"/bin/sh": "busybox"}
print(check(0o644, tree))
print(check(0o755, tree))
tree["/bin/busybox"] = "static-elf"
print(check(0o755, tree))
print(check(0o755, tree, "#!/bin/sh" + chr(13)))`,
      output:`init-not-executable
missing-interpreter
ready
missing-interpreter`,
      change:'세 번째 검사에서 링크 값을 절대 경로 /bin/busybox로 바꿔도 ready가 나온다. 마지막 검사의 chr(13)을 제거하면 이 경우도 통과한다.',
      debug:'마지막 예제의 chr(13)은 CRLF 줄 끝의 CR이 해석기 이름에 남은 상태다. 파일이 있어도 이름이 다르면 찾지 못한다. 원본 스크립트를 LF로 저장하고 아카이브를 다시 만든다.'
    },
    quiz:['/init은 실행 권한이 있고 첫 줄은 #!/bin/sh다. 디스크를 마운트하기 전 해석기를 찾지 못한다. 무엇을 먼저 확인할까?',['초기 아카이브의 /bin/sh와 링크 대상','빌드 PC의 /bin/sh 버전','아직 마운트하지 않은 디스크의 /bin/sh','부트로더의 기본 명령어 셸'],0,'스크립트의 인터프리터도 같은 초기 루트 안에서 해석할 수 있어야 한다.'],
    challenge:['디스크를 여는 드라이버는 정상인데 /init의 마지막 명령이 끝나자 커널이 멈췄다. 무엇을 조사할까?','PID 1의 종료 여부와 마지막 exec의 실패 로그를 조사한다. 새 루트에 실행 가능한 초기화 프로그램과 로더를 준비하고 전환 실패 시 진단 정보를 남겨야 한다.']
  },
  {
    title:'루트 장치와 부팅 로그',
    goal:'시리얼 로그의 마지막 성공 지점을 근거로 다음 조사 범위를 좁힌다.',
    theory:[
      ['커널 명령행의 독자','부트로더가 전달하는 명령행에는 출력 장치를 정하는 `console=`과 루트 장치를 나타내는 `root=` 같은 인수가 들어간다. QEMU ARM virt의 PL011 UART에는 흔히 ttyAMA0를 사용한다. 초기 사용자 공간에서 루트를 마운트하는 구성이라면 해당 프로그램이 어떤 인수를 해석하는지도 확인한다.'],
      ['장치 발견과 내용 해석','블록 장치를 발견했다는 메시지는 그 디스크의 내용을 파일시스템으로 읽었다는 증거까지 제공하지 않는다. 장치 이름이나 파티션 번호가 다르거나 대상 형식을 지원하지 않아 마운트에 실패할 수 있다. 비동기 장치가 아직 나타나지 않았다면 `rootwait`가 유용하지만 잘못된 이름을 주면 계속 기다릴 수 있다.'],
      ['관찰 가능한 경계 세우기','부트로더 로그, 커널 초기 메시지, 블록 장치 등록, 루트 마운트, 초기화 프로그램 시작을 서로 다른 경계로 기록한다. 조용한 콘솔에서는 실행이 멈춘 것과 출력만 사라진 것을 구별하기 어렵다. 직전 정상 설정과 비교할 때 한 번에 인수 하나씩 바꾸고 같은 시점의 로그를 보관한다.']
    ],
    example:'시각 0.32초에 vda가 등록되고 0.42초에 vda1을 찾을 수 없다고 한다. 파티션 없이 디스크 전체에 파일시스템을 만든 실습 이미지라면 올바른 이름은 /dev/vda이다. 두 로그 사이에 경과한 시간은 100ms다.',
    lab:{
      title:'부팅 사건의 마지막 증거 찾기',
      task:'초기 RAM을 생략한 예의 로그를 사건 이름으로 줄였다. 마지막으로 확인된 사건에 따라 다음 관찰 대상을 고른다.',
      code:`next_check = {"loader":"console", "kernel":"storage",
              "vda":"root-and-fs", "mounted":"init", "pid1":"app"}
logs = [
    [(0, "loader"), (110, "kernel"), (320, "vda")],
    [(110, "kernel"), (320, "vda"), (420, "mounted")],
    [(420, "mounted"), (590, "pid1")]]
for events in logs:
    t, name = events[-1]
    print(t, next_check[name])`,
      output:`320 root-and-fs
420 init
590 app`,
      change:'첫 사례 끝에 (400, "mounted")를 추가하면 출력이 400 init으로 바뀐다. 마운트까지 성공했다는 추가 증거를 반영한 결과다.',
      debug:'사건 목록을 역순으로 주면 시간 판단이 뒤집힌다. 단일 부팅에서 같은 시계로 수집한 자료만 모아 타임스탬프로 정렬한다.'
    },
    quiz:['마운트 성공 직후 /sbin/init을 실행하지 못했다. 직접적인 다음 검사는?',['부트로더를 다시 빌드한다','파티션을 추가한다','메모리 용량부터 늘린다','대상 루트에서 init의 권한과 로더를 확인한다'],3,'디스크와 파일시스템은 이미 마운트됐다. 다음 실행 단계의 의존성을 확인하는 것이 효율적이다.'],
    challenge:['부트로더의 마지막 줄만 보일 때 커널 실행 여부를 어떤 두 경로로 확인할 수 있을까?','보드에 맞는 콘솔 인수와 UART 연결을 대조한다. 디버거로 커널 진입점의 중단 여부를 별도로 확인하면 시리얼 출력과 실제 실행을 구별할 수 있다.']
  },
  {
    title:'Buildroot의 이미지 구성',
    goal:'호스트 도구, 개발용 파일과 실제 배포 이미지를 구분하고 의존성이 용량에 미치는 영향을 계산한다.',
    theory:[
      ['한 번의 빌드가 만드는 여러 결과','Buildroot는 보드 설정을 바탕으로 툴체인, 대상 패키지, 루트 파일시스템과 선택한 커널을 조립한다. `output/host`에는 PC에서 실행하는 도구와 대상용 개발 환경이 자리한다. `output/staging`은 대상 프로그램을 컴파일할 때 쓰는 sysroot를 가리키는 링크다.'],
      ['대상 트리와 배포 이미지','`output/target`은 대상 파일을 모아 두는 작업용 디렉터리다. 최종 소유권과 특수 파일 등은 이미지 생성 단계에서 달라질 수 있으므로 이 디렉터리를 그대로 복사하면 결과가 다를 수 있다. QEMU와 보드에는 해당 구성에 맞는 `output/images`의 산출물을 사용한다.'],
      ['추가 기능의 실제 비용','패키지 한 개를 선택하면 연결된 라이브러리 여러 개가 따라온다. 두 프로그램이 같은 라이브러리를 쓰면 디스크에서는 한 번만 계산해야 하고, 하나를 제거해도 공유 라이브러리가 남을 수 있다. 설정과 루트 오버레이를 소스 관리에 넣고 깨끗한 빌드로 최종 이미지 차이를 확인한다.']
    ],
    example:'계측 앱 180KiB와 로그 앱 70KiB가 각각 120KiB짜리 라이브러리를 공유한다. 두 기능을 넣은 파일 합계는 370KiB이며 로그 앱만 뺄 때 줄어드는 크기는 70KiB다. 압축이나 파일시스템 메타데이터는 이 계산에서 제외했다.',
    lab:{
      title:'의존성까지 포함한 파일 크기 계산',
      task:'가상 패키지 목록에서 직접 선택한 항목과 간접 의존성을 모두 찾아 중복 없이 합산한다.',
      code:`packages = {"sensor": (180, ["io"]), "log": (70, ["io"]),
            "io": (120, [])}
def size(selected):
    todo, seen = selected[:], set()
    while todo:
        name = todo.pop()
        if name not in seen:
            seen.add(name)
            todo.extend(packages[name][1])
    return sum(packages[n][0] for n in seen)
print(size(["sensor", "log"]))
print(size(["sensor"]))
print(size(["log"]))`,
      output:`370
300
190`,
      change:'io에 30KiB인 math를 의존성으로 추가하고 packages에 "math": (30, [])를 넣으면 세 결과가 각각 30KiB 늘어난다.',
      debug:'정의되지 않은 패키지까지 참조하면 KeyError가 발생한다. 오류 이름이 그래프의 어느 간선에서 유입됐는지 추적하고 패키지를 정의하거나 잘못된 참조를 고친다.'
    },
    quiz:['개발용 헤더와 링크용 파일이 필요하다. Buildroot에서 먼저 찾을 경로는?',['output/images','output/staging','대상의 /proc','커널 압축 이미지 내부'],1,'staging이 가리키는 sysroot는 대상 프로그램을 빌드할 때 필요한 개발 파일을 제공한다.'],
    challenge:['앱 한 개를 제외했는데 기존 빌드 디렉터리의 이미지 크기가 그대로다. 어떻게 검증할까?','다른 패키지가 그 앱을 요구하는지 확인한 뒤 분리된 출력 디렉터리에서 새 빌드를 실행한다. 압축 전 파일 목록과 최종 이미지 크기를 각각 비교해 남은 파일과 패딩 효과를 구별한다.']
  },
  {
    title:'Yocto의 레이어와 레시피',
    goal:'한 소스에서 여러 제품 이미지를 만들 때 공통 정책, 보드 차이, 앱 패키지를 어디에 둘지 설계한다.',
    theory:[
      ['빌드 방법을 담는 레시피','Yocto 프로젝트의 빌드 도구 BitBake는 레시피와 설정을 읽어 실행할 작업의 그래프를 만든다. 앱 레시피에는 소스 위치, 버전, 의존성, 빌드 방법을 적는다. 컴파일을 마쳤다는 사실만으로 앱이 실제 부팅 이미지에 들어가는 것은 아니다. 설치 경로를 정하고 패키지로 나눈 뒤 이미지 구성에서 선택해야 한다.'],
      ['재사용 경계로서의 레이어','레이어는 관련된 레시피와 설정을 묶어 관리하는 디렉터리다. 보드마다 달라지는 커널과 장치 트리는 BSP 레이어에, 제품군에서 공통으로 쓰는 앱과 이미지는 제품 레이어에 둘 수 있다. 다른 레이어의 레시피에 제한된 변경을 더하려면 `.bbappend`를 사용하고 대상 이름과 버전이 맞는지 확인한다.'],
      ['빌드 의존성과 실행 의존성','`DEPENDS`는 컴파일 등에 필요한 다른 레시피의 결과가 적절한 시점에 제공되도록 표현한다. `RDEPENDS`는 어떤 패키지를 설치할 때 다른 실행 패키지도 필요하다는 관계를 표현한다. 공유 라이브러리 관계의 일부는 자동 추론되지만 앱이 별도 프로그램을 이름으로 실행하는 관계까지 자동으로 알아내리라 기대하면 안 된다.']
    ],
    example:'두 보드에서 같은 계측 앱을 쓰고 개발 이미지에만 진단 도구를 넣는다. 앱 레시피 1개, 보드 설정 2개, 이미지 변형 2개를 조합하면 앱 소스를 복제하지 않고 4개 구성을 표현할 수 있다.',
    lab:{
      title:'제품 이미지와 개발 이미지의 파일 차이',
      task:'간단한 집합으로 설치 패키지를 합성한다. 빌드 전용 도구가 실제 이미지에 섞이지 않는지 확인한다.',
      code:`boards = {"A": "uart-a", "B": "uart-b"}
common = {"init", "sensor"}
runtime = {"sensor": {"decoder"}}
for board, driver in boards.items():
    for debug in (False, True):
        image = common | {driver}
        if debug:
            image.add("trace")
        image |= runtime["sensor"]
        print(board, *sorted(image))`,
      output:`A decoder init sensor uart-a
A decoder init sensor trace uart-a
B decoder init sensor uart-b
B decoder init sensor trace uart-b`,
      change:'trace를 common으로 옮기면 보드별 두 출력이 같아진다. 개발 도구를 항상 설치하는 정책으로 바뀐 것이다.',
      debug:'runtime을 반영하는 줄을 빼면 sensor가 있어도 decoder가 사라진다. 실제 빌드에서는 이미지의 패키지 명세와 앱의 실행 의존성을 대조한다.'
    },
    quiz:['앱이 부팅 후 별도 변환 도구를 실행한다. 그 도구가 누락된 경우 가장 직접적인 수정은?',['커널에 모든 디버깅 옵션을 켠다','도구를 빌드 PC에만 설치한다','앱 패키지의 실행 의존성에 도구 패키지를 명시한다','다른 보드의 장치 트리를 복사한다'],2,'패키지 설치 단계에서 충족되어야 할 관계다. 도구를 실행할 대상 시스템에 설치해야 한다.'],
    challenge:['두 보드에서 같은 앱을 배포한 뒤 한 보드만 재현 가능한 장애를 보인다. 어떤 차이를 먼저 비교할까?','소스와 레이어 리비전, MACHINE 및 최종 패키지 명세를 고정한다. 같은 앱 버전인지 확인한 뒤 보드별 커널 설정과 장치 트리, 런타임 패키지 차이를 차례로 좁힌다.']
  }]
};

window.BOOK[7].refs.push(
  ['Linux man-pages · 실행 파일과 해석기 오류','https://man7.org/linux/man-pages/man2/execve.2.html'],
  ['Linux 6.12 · 스크립트 첫 줄 해석 코드','https://github.com/torvalds/linux/blob/v6.12/fs/binfmt_script.c'],
  ['Linux · 프로세스별 메모리 통계','https://docs.kernel.org/filesystems/proc.html'],
  ['Linux man-pages · 파일 동기화','https://man7.org/linux/man-pages/man2/fsync.2.html'],
  ['Linux man-pages · 경로 교체','https://man7.org/linux/man-pages/man2/rename.2.html']
);
window.BOOK[7].lessons.push({
  title:'공유 페이지와 메모리 예산',
  goal:'프로세스마다 보이는 메모리 총합이 물리 메모리 사용량과 다른 이유를 페이지 단위로 계산한다.',
  theory:[
    ['주소를 확보한 시점과 실제로 쓴 시점','카메라 앱이 다음 프레임을 받을 64MiB의 주소 범위를 확보했다고 하자. 리눅스는 접근이 발생할 때 실제 페이지를 준비할 수 있다. 따라서 가상 주소 범위의 크기만으로 현재 RAM에 머무르는 양을 판단할 수 없다. 실제 계측에서는 첫 추론 전, 첫 추론 후, 여러 번 반복한 뒤를 구분해 같은 작업 단계의 수치를 비교한다.'],
    ['공유를 어느 쪽에 계산하는가','RSS는 프로세스에 매핑되어 물리 메모리에 상주하는 페이지의 크기를 합산한다. 같은 실행 코드가 두 프로세스에 매핑되면 양쪽 RSS에 모두 들어간다. PSS는 각 페이지의 크기를 공유한 매핑 수에 따라 나눠 반영한다. 모든 공유자가 같은 시점에 집계되고 중복 매핑이 없는 단순 모델에서는 PSS 합이 상주 페이지의 실제 합과 같다.'],
    ['프로세스를 하나 줄이면 얼마나 남을까','프로세스가 종료되면 그 프로세스만 사용한 페이지와 다른 프로세스도 사용한 페이지의 운명이 다르다. 공유자가 줄어 살아남은 프로세스의 PSS가 커져도 새 할당이 있었다고 단정할 수 없다. `/proc/PID/smaps_rollup`으로 같은 작업 단계의 Rss와 Pss를 확인하고, 시스템 전체의 가용 메모리도 따로 측정한다. 커널 자체의 메모리와 장치 전용 버퍼 등은 이 연습의 합계에 포함하지 않는다.']
  ],
  example:'두 앱의 전용 페이지가 각각 3개와 1개이고 2개를 공유한다. 페이지가 4KiB라면 RSS는 20KiB와 12KiB지만 PSS는 각각 16KiB와 8KiB다. 첫 앱을 닫으면 둘째 앱의 PSS가 12KiB로 증가한다.',
  lab:{
    title:'프로세스 종료 전후의 RSS와 PSS',
    task:'숫자 하나가 물리 페이지 하나를 가리킨다. 각 앱은 한 페이지를 한 번씩만 매핑한다. 공유자를 세고 두 통계가 달라지는 과정을 검산한다.',
    code:`from collections import Counter
def report(apps):
    refs = Counter(p for pages in apps.values() for p in pages)
    total = 0
    for app, pages in apps.items():
        rss = len(pages)*4
        pss = sum(4/refs[p] for p in pages)
        total += pss
        print(app, rss, round(pss, 2))
    assert abs(total-4*len(refs)) < 1e-8
    print("mapped", len(refs)*4)
apps = {"cam": [1,2,3,7,8], "log": [4,7,8]}
report(apps)
del apps["cam"]
report(apps)
report({})`,
    output:`cam 20 16.0
log 12 8.0
mapped 24
log 12 12.0
mapped 12
mapped 0`,
    change:'log에 전용 페이지 5를 추가한다. 두 측정에서 log의 RSS와 PSS가 각각 4KiB 늘고 cam은 변하지 않는다.',
    debug:'공유 수를 앱의 전체 개수로 대체하면 전용 페이지까지 나누어 첫 단언이 실패한다. 각 페이지가 등장한 횟수를 독립적으로 구한다.'
  },
  quiz:['4KiB 페이지 3개를 두 앱이 모두 공유하고 전용 페이지는 없다. 한 앱이 종료된 뒤 남은 앱의 PSS 변화는?',['12에서 6KiB','12에서 12KiB','6에서 6KiB','6에서 12KiB'],3,'상주 페이지는 3개 그대로다. 페이지당 분담액이 2KiB에서 4KiB로 증가한다.'],
  challenge:['동일한 모델을 사용하는 검사기 세 대가 각각 독립 프로세스로 동작한다. 파일 기반 가중치와 각 앱의 변환 버퍼를 어떻게 구분할까?','프로세스별 smaps에서 파일 매핑과 익명 메모리를 구분해 PSS, 전용 페이지, 수정된 페이지를 비교한다. 첫 추론 뒤 각 앱의 전용 메모리가 늘면 변환 결과를 별도 버퍼로 복제하는지 조사한다.']
},{
  title:'설정 파일의 원자적 교체와 복구',
  goal:'다른 프로세스가 변경을 관찰하는 시점과 전원 중단 뒤에도 변경이 남는 시점을 구분한다.',
  theory:[
    ['독자가 읽는 도중 설정을 바꾸면','센서 보정값을 기존 파일에 덮어쓰는 도중 다른 프로세스가 읽으면 새 파일의 일부만 볼 수 있다. 한 가지 해결법은 같은 디렉터리에 임시 파일을 만들어 내용을 완성한 뒤 rename으로 최종 경로를 교체하는 것이다. 기존 경로가 있었다면 같은 파일시스템 안에서 교체되는 순간에도 그 이름을 여는 독자는 이전 파일 또는 새 파일을 얻는다.'],
    ['열려 있는 파일과 새로 여는 파일','열린 파일 기술자는 이름이 가리키던 파일을 계속 참조한다. 경로를 교체해도 이미 열어 둔 파일 기술자가 자동으로 새 내용으로 바뀌지 않는다. 보정값을 오래 사용하는 서비스라면 버전 변경을 알리고 작업의 경계에서 다시 열게 해야 한다. 여러 파일을 독립적으로 교체하면 서로 다른 세대가 섞일 수 있어 한 세트로 묶거나 버전을 가리키는 목록을 사용한다.'],
    ['언제 저장 완료라고 말할 수 있는가','일반적인 리눅스 로컬 파일시스템에서 새 내용을 모두 쓰고 사용자 공간 버퍼를 비운 뒤 임시 파일을 fsync한다. 교체 후에는 그 이름을 담는 부모 디렉터리도 fsync해 경로 갱신을 동기화한다. 각 단계의 오류를 확인해 성공이 확인된 뒤에만 완료를 알린다. 동기화 전 장애에서 정확히 어느 상태가 남는지는 파일시스템과 저장장치에 따라 달라질 수 있다.']
  ],
  example:'버전 4를 계속 열어 둔 계측기와 매번 다시 여는 표시기가 있다. 버전 5로 경로를 교체한 직후 두 화면은 각각 4와 5를 볼 수 있다. 이때 부모 디렉터리 동기화가 끝났다는 증거는 아직 없다.',
  lab:{
    title:'교체 단계마다 관찰자가 보는 버전 비교',
    task:'가상 저장 절차에서 파일 내용 동기화, 이름 교체, 디렉터리 동기화를 구분한다. 마지막 열은 절차상 완료를 확인한 버전이다. 실제 장애 복구 결과의 예측값은 아니다.',
    code:`def publish(steps):
    handle = visible = confirmed = 4
    ready = False
    for op in steps:
        if op == "file":
            ready = True
        elif op == "rename":
            if not ready:
                print("missing-file-sync")
                return
            visible = 5
        elif op == "dir":
            confirmed = visible
        elif op == "open":
            handle = visible
        print(op, handle, visible, confirmed)
publish(["file", "rename", "dir", "open"])
publish(["rename"])`,
    output:`file 4 4 4
rename 4 5 4
dir 4 5 5
open 5 5 5
missing-file-sync`,
    change:'첫 목록에서 dir을 빼면 새로 연 독자는 5를 보지만 마지막 열은 4다. 교체와 완료 판정이 일치하지 않는 구간을 찾는다.',
    debug:'rename 처리에서 handle까지 갱신하면 기존 독자의 버전이 즉시 바뀐다. 경로와 열린 파일의 참조를 분리하고 open 사건에서만 새 참조를 가져온다.'
  },
  quiz:['파일 자체의 fsync와 같은 디렉터리 안에서의 rename이 성공했다. 이 절차에서 이름 변경을 동기화할 다음 대상은?',['원래 열어 둔 파일','부모 디렉터리','프로세스의 작업 메모리','사용자 공간 출력 버퍼'],1,'교체된 경로는 디렉터리의 정보다. 파일 내용과 이름의 지속성을 별도로 다룬다.'],
  challenge:['카메라 보정 행렬과 렌즈 계수를 각각 교체하는 동안 앱이 서로 다른 버전을 읽었다. 읽기 규칙을 설계하라.','같은 세대의 두 파일을 별도 이름으로 완성해 동기화하고 두 이름을 담은 목록을 한 번에 교체한다. 독자는 목록을 한 번만 열어 두 파일의 버전을 대조하고, 기존 독자가 끝날 때까지 이전 세대를 유지한다.']
});
