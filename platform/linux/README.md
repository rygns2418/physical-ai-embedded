# ARM64 Linux에 장치 한 개를 추가하고 사용자 공간까지 검증하기

[06–09단원 본 실습](../design/linux-system.md)에서는 TF-A와 U-Boot를 거쳐 커널을 실행한다. 이 문서에서는 같은 커널을 직접 부팅해 장치 트리와 드라이버를 따로 점검한다.

한 장치의 허용 각도를 펌웨어가 전달하고, Linux가 해석하고, 첫 사용자 프로세스가 명령에 적용하도록 구현한다. 한계값이 어디에서 결정되는지 알아보려면 **같은 커널과 같은 사용자 프로그램을 둔 채 DTB만 교체**해 본다. 800 mrad는 0.8 rad이다. 입력 1000 mrad가 800 mrad로 제한되면 실제 축이 어느 위치에 있는지는 아직 알 수 없다. 그 정보는 MCU의 응답에서 온다.

호스트에서 ARM64 커널과 사용자 프로그램을 직접 빌드한다. 게스트는 QEMU `virt`이고 별도 하드웨어나 호스트 관리자 권한이 필요 없다. 이 과제의 측정 범위는 DT 전달, 내장 드라이버 결합, 명령 변환과 응답 중계다. 실물 회로의 전원 순서, DDR 훈련, 물리적 제동 성능, 최악 지연의 상한은 따로 검증해야 한다. 예제의 한계값은 가상 장치 수업용이다.

## 1. 전용 작업공간 준비

Linux 또는 WSL2의 Ubuntu 24.04를 기준으로 한다. 커널 소스와 결과물은 공백과 콜론이 없는 Linux 파일시스템 경로에 둔다. WSL에서는 홈 디렉터리를 권장한다. 아래의 모든 명령은 이 README가 있는 `platform/linux`에서 실행한다.

| 준비물 | Ubuntu에서 해당하는 패키지 또는 파일 |
| --- | --- |
| 호스트 빌드 도구 | `build-essential bc bison flex libssl-dev libelf-dev`, Bash, 기본 GNU 도구 |
| AArch64 C 컴파일러와 정적 libc | `gcc-aarch64-linux-gnu binutils-aarch64-linux-gnu libc6-dev-arm64-cross` |
| 가상 보드와 DT 도구 | `qemu-system-arm device-tree-compiler` |
| 검증 및 선택 실습 | `python3`, 선택적으로 `u-boot-qemu` |
| 커널 | 전체 커널 소스가 필요하다. [Linux 6.12 발표본](https://www.kernel.org/pub/linux/kernel/v6.x/linux-6.12.tar.xz) 또는 6.12 계열의 전용 소스 트리를 준비한다. |

빌드 스크립트는 패키지를 설치하거나 커널을 내려받지 않는다. 이미 실습 도구가 준비된 환경에서 다음 명령으로 경로와 버전을 확인한다.

```sh
export KERNEL_SRC="$HOME/src/linux-6.12"
export OUT="$PWD/out"
export JOBS=4
test -f "$KERNEL_SRC/drivers/misc/Makefile"
aarch64-linux-gnu-gcc -dumpmachine
aarch64-linux-gnu-gcc -print-file-name=libc.a
qemu-system-aarch64 --version
dtc --version
```

위 세 환경변수는 생략하면 같은 기본값을 쓴다. `libc.a`는 라이브러리 파일의 실제 경로가 나와야 한다. 도구 이름이 다른 경우 `CROSS_COMPILE`에 접두사와 마지막 하이픈을 지정하고 `QEMU`에 실행 파일 경로를 지정한다.

**소스 트리 변경 범위**는 `drivers/misc/book_limit.c` 추가와 `drivers/misc/Makefile`에 `obj-y += book_limit.o` 한 줄 추가다. 전용 사본을 쓰고 기존에 작업하는 커널은 가리키지 않는다. 같은 파일로 재실행하면 줄이 중복되지 않는다. 실습 중 드라이버 소스를 고쳤다면 두 사본의 차이를 `diff -u book_limit.c "$KERNEL_SRC/drivers/misc/book_limit.c"`로 검토하고 직접 일치시킨다. 다른 내용의 파일을 자동으로 덮어쓰지 않는다.

## 2. 세 산출물을 따로 만든 뒤 한 번에 부팅한다

```sh
bash build.sh kernel
bash build.sh root
bash build.sh dtb
python3 smoke.py
```

처음 세 줄은 `bash build.sh`로 한 번에 수행할 수도 있다. 각 단계가 끝날 때 아래 자료를 비교한다.

| 단계 | 확인할 파일 | 판단 근거 |
| --- | --- | --- |
| `kernel` | `out/kernel/.config`와 `out/kernel/arch/arm64/boot/Image` | `tinyconfig`에 직렬 콘솔, ELF 실행, 초기 RAM 파일시스템, sysfs 등을 추가한다. `olddefconfig`가 의존성을 반영한 뒤 최종 설정을 검사한다. |
| `root` | `out/init`과 `out/root.cpio` | 정적 AArch64 ELF와 장치 노드 목록이다. 커널 소스의 `gen_init_cpio`가 목록을 기록하므로 호스트에 장치 파일을 만들 필요가 없다. |
| `dtb` | `out/virt.dtb`, `out/limit.dtbo`, `out/book.dtb` | QEMU가 만든 원본에 `limit.dtso`로 만든 오버레이를 합친다. 원본과 합성본의 차이는 새 장치 노드에서 확인한다. |
| `smoke.py` | 표준 출력과 종료 코드 | 호스트가 `bash run.sh`를 자식 프로세스로 실행한다. 실제 게스트의 드라이버 로그와 준비 행을 검사하고 양쪽 경계, 잘못된 입력, MCU 응답을 시험한다. 종료할 때 자신이 띄운 QEMU를 정리한다. |

```sh
grep -E 'CONFIG_(TTY|SERIAL_AMBA_PL011_CONSOLE|BINFMT_ELF|BLK_DEV_INITRD|SYSFS|OF)=' "$OUT/kernel/.config"
aarch64-linux-gnu-readelf -h "$OUT/init" | grep Machine
aarch64-linux-gnu-readelf -l "$OUT/init" | grep INTERP || echo "No INTERP"
fdtget -t s "$OUT/book.dtb" /book-axis compatible
fdtget -t u "$OUT/book.dtb" /book-axis book,limit-mrad
```

기본 설정에서 `AArch64`, `No INTERP`, `book,axis-limit-v1`, `800`을 예상한다. `INTERP`가 필요한 동적 실행 파일을 넣으면 파일 자체가 있어도 지정된 로더가 없어 `/init` 실행에 실패할 수 있다. 외부 디스크, 네트워크, 모듈 적재 기능을 검토할 때는 별도 출력 트리에서 범용 기본 설정과 비교한다.

```sh
PROFILE=defconfig OUT="$PWD/out-default" bash build.sh
OUT="$PWD/out-default" python3 smoke.py
diff -u "$OUT/kernel/.config" "$PWD/out-default/kernel/.config" | head -80
```

`defconfig` 빌드는 더 오래 걸릴 수 있다. 두 설정 모두 이 실습에서 만드는 커널 산출물은 `Image`다. 모듈 파일을 배포하려면 별도 빌드와 이미지 구성이 필요하다.

## 3. 한계값을 누가 읽고 누가 적용하는가

1. `env.sh`에서 CPU를 Cortex-A57 한 개, RAM을 256 MiB로 지정한다. `build.sh`가 `dumpdtb`로 읽은 가상 보드와 `run.sh`가 실행하는 보드가 일치해야 한다. QEMU 버전이나 하드웨어 인자를 바꾸면 `bash build.sh dtb`를 다시 실행한다.
2. `limit.dtso`는 루트 아래에 `/book-axis`를 추가한다. 이 노드는 주소를 점유하지 않는 가상 장치다. `compatible`은 드라이버가 지원하는 형식을, `book,limit-mrad`는 보드마다 달라질 수 있는 양의 정수 한 개를 나타낸다. 두 이름은 교재 전용으로 정의했다.
3. `book_limit.c`에서 `of_match_table`의 문자열이 맞으면 커널이 `book_probe`를 호출한다. 속성의 셀 수가 하나인지, 값이 1~10000인지 검사한 뒤 장치별 메모리에 복사한다. 등록에 성공한 장치에만 읽기 전용 `limit_mrad` 속성이 나타난다. `obj-y`로 링크했으므로 사용자 공간에서 모듈을 올릴 필요가 없다.
4. `root.list`가 `/dev/console`과 `/dev/ttyAMA0`를 제공한다. 커널이 `/init`을 PID 1로 실행하면 `init.c`가 직렬 포트를 raw 모드로 전환하고 에코를 끈다. sysfs를 마운트한 뒤 `/sys/bus/platform/devices/book-axis/limit_mrad`에서 값을 한 번 읽는다. 이 경로는 예제의 노드 이름과 위치에 의존한다.
5. `/init`은 입력을 검사하고 목표값을 `max(-L, min(L, target))`으로 제한한다. MCU 응답을 받으면 호스트가 명령과 응답을 구별할 수 있도록 앞에 `R `을 붙인다. 한계값을 읽지 못하면 진단을 남기고 기다리며 준비 행을 내보내지 않는다.

## 4. 직렬 인터페이스와 판정 기준

통합 호스트는 `bash run.sh`의 표준 입출력을 파이프로 연결한다. QEMU는 `-serial stdio -monitor none`으로 실행한다. 부팅 로그가 끝나고 `READY AP 800`을 확인한 뒤 송신한다. 명령은 ASCII, 필드 사이 공백 한 개, 끝에 LF 한 바이트를 사용한다. 게스트가 에코하지 않으므로 터미널에서 입력 문자가 보이지 않는다. 터미널로 시험할 때는 Ctrl+J로 LF를 보낸다.

| 호스트가 보낸 한 줄 | AP에서 돌아오는 한 줄 | 이유 |
| --- | --- | --- |
| `P 1 100` | `C 1 100` | 한계 안에 있다. |
| `P 2 -950` | `C 2 -800` | 순번을 보존하고 목표만 제한한다. |
| `S 1 100 0 35 OK` | `R S 1 100 0 35 OK` | 순번, 적용 목표, 위치, 틱, 상태를 보존한다. |
| `E 2 STALE` | `R E 2 STALE` | 오래된 순번이라는 MCU의 판단을 전달한다. |
| `E 0 FORMAT` | `R E 0 FORMAT` | 구문 오류에 대한 MCU 응답을 전달한다. |
| `READY MCU`, `P 0 9`, `P 5 10001` | 응답 없음 | 초기 표식 또는 입력 범위를 벗어난 요청이다. |

`P`의 순번은 1~2147483647이고 목표 입력은 −10000~10000 mrad이다. `S`의 상태는 `OK`, `LIMIT`, `HOLD`만 허용한다. LF를 제외한 길이가 127바이트를 넘거나 제어 문자가 섞이면 그 줄 전체를 버리고 다음 LF 뒤에 다시 수신한다. AP는 중복 순번을 판단하지 않는다. MCU가 마지막으로 채택한 순번을 알고 있기 때문이다. `smoke.py`가 보내는 상태 행은 중계 기능을 시험하기 위한 합성 입력이다. 실제 MCU와 연결한 결과는 별도로 표시한다.

## 5. 가설을 바꾸어 검증한다

**가설 A.** 한계가 사용자 프로그램에 고정되어 있다면 DTB만 바꿔도 결과는 그대로일 것이다. 합성본의 복사본 한 개만 변경한다.

```sh
sha256sum "$OUT/kernel/arch/arm64/boot/Image" "$OUT/root.cpio"
cp "$OUT/book.dtb" "$OUT/half.dtb"
fdtput -t u "$OUT/half.dtb" /book-axis book,limit-mrad 400
DTB="$OUT/half.dtb" EXPECT_LIMIT=400 python3 smoke.py
sha256sum "$OUT/kernel/arch/arm64/boot/Image" "$OUT/root.cpio"
```

두 해시가 유지된 상태에서 `probe limit_mrad=400`, `READY AP 400`, `C 2 400`까지 함께 바뀌면 가설 A를 기각한다. 해당 명령의 원래 요청은 10000 mrad이다. 이 실험의 세 관측값은 각각 커널의 해석, 사용자의 읽기, 사용자 명령에 대한 실제 제한을 확인한다.

**가설 B.** 노드를 비활성화해도 드라이버가 기본값으로 시작할 것이다. 상태만 바꾸어 시험한다.

```sh
cp "$OUT/book.dtb" "$OUT/off.dtb"
fdtput -t s "$OUT/off.dtb" /book-axis status disabled
DTB="$OUT/off.dtb" timeout 30s bash run.sh > "$OUT/off.log" || test "$?" -eq 124
grep -E 'book-axis|limit_mrad|READY AP' "$OUT/off.log"
```

`limit_mrad` 파일을 열지 못했다는 메시지가 나오고 `READY AP`가 없어야 한다. 시간 초과만으로는 어느 단계에서 멈췄는지 알 수 없다. `status`는 유지하고 속성값만 0으로 바꾼 시험도 추가한다. 이때는 `probe`가 잘못된 범위를 진단한 뒤 속성을 제공하지 않아야 한다. 두 실패 사례를 통해 장치가 생성되지 않은 경우와 생성 후 초기화가 거부된 경우를 구분한다.

## 6. 선택 실습 · U-Boot를 거쳐 같은 산출물 부팅하기

06단원의 ARM64용 U-Boot 바이너리가 있으면 `bash uboot.sh`를 실행한다. 기본 경로는 `/usr/lib/u-boot/qemu_arm64/u-boot.bin`이고 다른 바이너리는 `UBOOT`로 지정한다. `booti` 명령을 지원하는 QEMU ARM64용 빌드를 사용한다.

1. 각 파일을 QEMU의 범용 로더로 RAM에 올린다. `Image`는 `0x42000000`, `root.cpio`는 `0x48000000`, `book.dtb`는 `0x49000000`에 놓는다. 256 MiB RAM의 주소 범위는 `0x40000000` 이상 `0x50000000` 미만이다. 각 주소 차이로 파일 크기의 상한을 확인한다.
2. 자동 부팅 카운트다운 중 Enter를 누르고 `bdinfo`로 RAM을 확인한다. `fdt addr 0x49000000`과 `fdt print /book-axis`로 전달할 속성을 먼저 읽는다.
3. 스크립트 맨 앞에 출력된 `setenv bootargs ...`와 `booti ...` 두 줄을 순서대로 입력한다. raw initramfs는 파일 자체에 부트 이미지용 크기 헤더가 없어 주소와 함께 실제 길이를 16진수로 넘긴다. 길이는 빌드에 따라 달라진다.
4. `Starting kernel` 이후 드라이버 로그와 `READY AP 800`을 확인한다. 이 경로에서만 모니터와 직렬 입력을 다중화하므로 Ctrl+A를 누른 뒤 X로 종료한다.

가상 로더가 RAM에 배치한 파일을 U-Boot가 인계하는 시험이다. 플래시에서 스스로 이미지를 검색하는 절차, TF-A 체인과 실물 보드별 초기화는 이 시험 범위에 들어가지 않는다.

## 7. 실제 장애 분석 · U-Boot의 마지막 출력 뒤에서 멈춘 이유

Ubuntu 24.04의 QEMU virt, U-Boot `2024.01+dfsg-1ubuntu5`, Linux 6.12 ARM64 `tinyconfig` 조합에서 직접 커널을 시작하면 준비 행이 나왔지만 U-Boot 경로에서는 `Starting kernel ...` 뒤에 아무것도 보이지 않았다. 이 문장은 U-Boot가 제어권을 넘기려 한다는 증거다. 커널이 첫 명령부터 실행하지 못했다는 결론은 아직 내릴 수 없다. 다음은 이 실습을 검증하면서 실제로 좁혀 간 순서다.

### 먼저 정식 콘솔보다 이른 관측 지점을 확보한다

`bash uboot.sh`로 들어가서 자동 부팅을 중단한다. 스크립트가 제시한 첫 번째 명령을 아래처럼 바꾸고, 두 번째 `booti` 명령은 그 실행에서 출력한 주소와 길이를 그대로 쓴다. 현재 교재 스크립트에는 이미 수정이 반영되어 있으므로 정상 경로에서는 초기 로그가 늘어나는 것만 관찰할 수 있다.

```text
setenv bootargs console=ttyAMA0,115200 rdinit=/init earlycon=pl011,0x09000000 ignore_loglevel
```

`earlycon`은 정식 직렬 콘솔의 초기화를 기다리지 않고 이 보드의 PL011 레지스터를 사용한다. `ignore_loglevel`은 콘솔에서 보이는 메시지 수준의 제한을 풀어 준다. 원래 실패한 구성에서는 이때 `synchronous external abort`가 드러났다. 의심할 범위가 부트 명령 전체에서 커널 초기화 중 외부 접근으로 좁혀졌다. 주소는 이 virt 구성에서 검증한 값이다. 다른 보드에서는 해당 UART의 물리 주소부터 확인한다.

실패 때의 PC를 그때 사용한 `Image`와 같은 빌드의 `vmlinux`에서 찾는다. 아래에는 **링크 시점 가상 주소**를 입력한다. 커널 위치가 실행 때 무작위화됐다면 로그의 재배치량을 반영하거나 격리된 진단용 게스트에 한해 `nokaslr`를 부팅 인자에 추가하고 다시 기록한다. `0x09000000`은 UART 주소이므로 PC 자리에 넣지 않는다.

```sh
source ./env.sh
read -r -p "링크 주소로 환산한 PC (0x...) " pc
aarch64-linux-gnu-addr2line -e "$KBUILD_DIR/vmlinux" -f -i "$pc"
aarch64-linux-gnu-nm -n "$KBUILD_DIR/vmlinux" | grep -E 'amba_(device_add|read_periphid)'
```

당시 주소를 추적하니 `amba_device_add`에서 장치 ID를 확인하는 경로의 `readl`이 드러났다. `-i`는 디버그 정보가 있는 경우 인라인 호출 문맥까지 보여 준다. 최소 빌드에 행 정보가 없으면 함수명만 나오거나 `??:0`이 나올 수 있다. 이때는 심벌과 디스어셈블리의 오프셋을 대조하거나 디버그 정보를 넣은 새 커널로 같은 실패를 재현한다. 다른 빌드의 주소에 이전 로그를 그대로 대입하지 않는다.

### 보드 이름이 같아도 주변장치 구성이 같은지 비교한다

`-kernel`로 진입하는 보드와 `-bios`로 펌웨어를 올리는 보드의 설명을 각각 추출한다. 앞서 생성한 정상 산출물은 보존하고, 비교 파일은 새 임시 디렉터리에 둔다. 아래 명령은 장치 트리를 출력한 뒤 QEMU를 종료한다. 펌웨어나 게스트를 실행해 오류를 일으킬 필요가 없다.

```bash
source ./env.sh
rom="${UBOOT:-/usr/lib/u-boot/qemu_arm64/u-boot.bin}"
diag=$(mktemp -d)
for variant in default fixed; do
    machine=virt
    if [[ "$variant" == fixed ]]; then machine=virt,acpi=off; fi
    "$QEMU" -machine "$machine,dumpdtb=$diag/$variant-direct.dtb" \
        "${vm[@]}" -serial null "${linux_args[@]}"
    "$QEMU" -machine "$machine,dumpdtb=$diag/$variant-bios.dtb" \
        "${vm[@]}" -serial null -bios "$rom"
    for boot in direct bios; do
        dt="$diag/$variant-$boot.dtb"
        printf '%s\n' "$dt"
        fdtget -l "$dt" / | grep -E '^(pl061@|gpio-keys|pl011@)' || true
        if fdtget -l "$dt" / | grep -qx 'pl061@9030000'; then
            fdtget -t x "$dt" /pl061@9030000 reg
        fi
    done
done
```

| 비교 조건 | 이번에 확인한 단서와 판정 방법 |
| --- | --- |
| 기본 `virt`, 직접 커널 진입 | `/pl061@9030000`이 있었다. 이 트리에 가상 축 노드를 덧붙여 두 경로에서 공통으로 사용했다. |
| 기본 `virt`, U-Boot 펌웨어 | 같은 GPIO 노드가 없었다. 직접 진입용 트리가 설명하는 주소에 이 기계가 같은 장치를 제공하지 않았다. |
| `virt,acpi=off`로 통일 | 두 경로에 같은 GPIO 장치가 구성되는지 확인한다. 수정 후 U-Boot를 거쳐 드라이버의 `probe` 메시지와 `READY AP 800`까지 실제로 확인했다. |

[QEMU 8.2.2의 virt 보드 생성 코드](https://github.com/qemu/qemu/blob/v8.2.2/hw/arm/virt.c#L2114-L2118)를 보면 지원되는 AArch64 구성에서 펌웨어가 있고 ACPI가 활성화되면 전원 관련 이벤트를 위한 ACPI GED 장치를 만들며, 다른 경로에서는 PL061 GPIO를 만든다. [Linux 6.12 AMBA 버스 구현](https://github.com/torvalds/linux/blob/v6.12/drivers/amba/bus.c#L126-L184)은 장치의 주변장치 ID를 확인하기 위해 MMIO 영역 뒤쪽을 읽는다. 시작 주소가 `0x09030000`이고 길이가 `0x1000`이면 첫 주변장치 ID 레지스터 후보는 `0x09030fe0`이다. 이는 소스에서 계산한 **예상 물리 주소**다. 오류 로그의 PC나 가상 주소와 구별한다.

이 사례의 핵심은 가상 하드웨어와 커널에 전달한 설명의 불일치다. 커널 인자에 `acpi=off`만 추가해도 QEMU가 이미 생성한 하드웨어는 바뀌지 않는다. 그래서 `build.sh`의 DTB 추출, `run.sh`의 직접 실행, `uboot.sh`의 펌웨어 실행에서 모두 QEMU의 `-machine virt,acpi=off`를 사용한다. 기존 결과 폴더가 있다면 `bash build.sh dtb`와 `python3 smoke.py`를 실행한 후 U-Boot 경로도 확인한다.

QEMU 버전, 호환 머신 이름, 펌웨어 구성에 따라 차이가 사라질 수도 있다. 그 경우 이번 사례를 그대로 적용하기 전에 실제 트리의 `reg`와 대상 기계의 메모리 맵을 대조한다. 임의의 장치 노드를 지우는 방식은 다른 노드의 참조와 전원 이벤트 경로를 깨뜨릴 수 있다. 초기 로그 옵션의 의미는 [Linux 커널 매개변수](https://docs.kernel.org/6.12/admin-guide/kernel-parameters.html)에서 확인할 수 있다.

## 8. 선택 심화 · TF-A와 Little Kernel의 진입 지점 비교

세 실험에서 같은 바이너리가 맡는 역할이 서로 다르다. 각 경로의 마지막 확인 지점을 먼저 정한다.

| 경로 | 처음 실행하는 코드와 다음 단계 | 여기서 확인할 결과 |
| --- | --- | --- |
| 6절 `uboot.sh` | QEMU 펌웨어로 U-Boot를 시작하고 미리 배치한 Linux·initramfs·DTB를 인계한다. | Linux 드라이버 로그와 PID 1의 준비 행 |
| 아래 TF-A 실습 | BL1에서 시작해 BL2가 후속 이미지를 준비하고 BL31을 거쳐 BL33으로 지정한 U-Boot에 진입한다. | BL2·BL31 로그, FIP 안의 이미지 목록, U-Boot 프롬프트 |
| 아래 LK 실습 | QEMU가 ARM64용 LK 테스트 이미지를 직접 시작한다. | LK의 초기화와 셸 진입, 실행한 대상 이름 |

### A. BL2가 준비한 정보와 BL31이 계속 맡는 기능

TF-A의 일반적인 AArch64 경로에서 BL2는 펌웨어 묶음인 FIP에서 다음 단계의 이미지를 찾아 적재하고 진입 정보를 마련한다. QEMU 포트에서는 CPU 전원 관리 호출에 필요한 PSCI 정보 등을 장치 트리에 반영한다. BL31은 EL3의 런타임 펌웨어로서 다음 실행 환경으로 넘긴 뒤에도 남아 표준 전원 관리 요청 등을 처리한다. BL32에는 선택적인 보안 영역 페이로드가 들어갈 수 있다. 이 연습은 BL32를 비워 두고 비보안 영역에 진입할 BL33으로 U-Boot를 사용한다.

06단원의 [TF-A v2.12.0 소스](https://github.com/ARM-software/arm-trusted-firmware/tree/v2.12.0)를 별도 전용 디렉터리에 준비한다. 이 절에는 호스트용 C 도구, OpenSSL 개발 파일, dtc와 AArch64 도구가 필요하다. 아래에서는 `TFA_SRC`가 그 소스 디렉터리이고 `UBOOT`가 ARM64용 원본 U-Boot 파일이다. 새로운 디버그 출력 폴더를 쓸 수 있는 상태에서 진행한다.

```bash
(
    set -eu
    src="${TFA_SRC:-$HOME/src/arm-trusted-firmware}"
    bl33=$(realpath "${UBOOT:-/usr/lib/u-boot/qemu_arm64/u-boot.bin}")
    test -r "$bl33"
    cd "$src"
    make -j2 PLAT=qemu ARCH=aarch64 CROSS_COMPILE=aarch64-linux-gnu- \
        DEBUG=1 LOG_LEVEL=40 BL33="$bl33" all fip
    img="$PWD/build/qemu/debug"
    tools/fiptool/fiptool info "$img/fip.bin"
    python3 - "$img" <<'PY'
from pathlib import Path
import sys
out = Path(sys.argv[1])
bl1 = (out / "bl1.bin").read_bytes()
fip = (out / "fip.bin").read_bytes()
if not bl1 or not fip or len(bl1) > 0x40000:
    raise SystemExit("Check image sizes before placing FIP")
(out / "book-flash.bin").write_bytes(bl1.ljust(0x40000, b"\0") + fip)
PY
    qemu-system-aarch64 -machine virt,secure=on,virtualization=on,acpi=off \
        -cpu cortex-a57 -smp 1 -m 1024M -nographic -nic none \
        -bios "$img/book-flash.bin"
)
```

U-Boot 자동 부팅을 중단하고 `version`과 `bdinfo`를 기록한다. FIP 안에서 BL2, EL3 런타임 펌웨어, 비보안 페이로드 항목을 확인하고 직렬 로그의 어떤 단계와 대응하는지 표시한다. BL1이 256 KiB보다 짧아도 FIP의 시작 위치는 `0x40000`이다. 파일을 단순히 이어 붙이면 BL1이 기대한 위치와 실제 묶음 위치가 달라질 수 있다.

이 실습은 보안 영역을 켜고 RAM 용량도 1 GiB로 변경하므로 6절의 256 MiB용 DTB를 그대로 넘기지 않는다. Linux까지 확장할 때는 TF-A와 U-Boot를 거친 **해당 구성의 트리**에서 PSCI, 사용 가능한 메모리, 예약 영역을 확인하고 그 위에 장치 설명을 합성해야 한다. 보안 영역을 켰다는 사실만으로 부팅 이미지의 서명 검증이 구성되지는 않는다.

설계와 배치 근거는 [TF-A 2.12 펌웨어 설계](https://trustedfirmware-a.readthedocs.io/en/v2.12.0/design/firmware-design.html), [같은 버전의 QEMU 포트 문서](https://github.com/ARM-software/arm-trusted-firmware/blob/v2.12.0/docs/plat/qemu.rst), [U-Boot의 QEMU ARM 안내](https://docs.u-boot.org/en/latest/board/emulation/qemu-arm.html)에서 확인한다. TF-A 릴리스에 따라 완성된 BIOS 파일 생성 여부가 다르다.

### B. LK의 기동과 스레드 초기화 관찰

Little Kernel은 자체 스케줄러와 초기화 절차를 갖는 소형 임베디드 커널이다. 일부 제품은 이를 기반으로 부팅 매체를 읽고 운영체제에 제어를 넘기는 기능을 구현한다. 그런 제품에서는 특정 빌드가 비보안 부트로더 역할을 맡을 수 있다. 여기서 실행하는 공식 `qemu-virt-arm64-test` 프로젝트의 목표는 LK 자체의 실행 경계를 관찰하는 것이다.

공식 [LK 소스](https://github.com/littlekernel/lk)를 전용 폴더에 준비하고 [시작 안내](https://github.com/littlekernel/lk/blob/master/docs/getting_started.md)에 따라 ARM64 베어메탈 도구를 PATH에 둔다. 예시는 `aarch64-elf-gcc`를 사용한다. Linux용 정적 /init을 만들 때 사용한 libc와 도구 접두사가 다를 수 있다. 아래 명령은 `-6`과 `-X`를 지원하는 공개 실행 스크립트를 기준으로 한다.

```bash
(
    set -eu
    cd "${LK_SRC:-$HOME/src/lk}"
    git rev-parse HEAD
    command -v aarch64-elf-gcc
    test -r project/qemu-virt-arm64-test.mk
    scripts/do-qemuarm -6 -X
    make -j2 qemu-virt-arm64-test
    scripts/do-qemuarm -6
)
```

먼저 `-X`가 표시한 기계 이름, CPU, 메모리, `-kernel` 뒤의 파일 경로를 기록한다. 다음에는 LK 배너와 프로젝트 이름, 힙·스레드·타이머 초기화 또는 셸 진입 중 실제로 보이는 표식을 기록한다. 셸을 제공하는 빌드에서는 `help`로 등록 명령을 확인하고 Ctrl+A 뒤 X로 종료한다. 공개 스크립트는 리비전에 따라 옵션과 기본 CPU가 달라질 수 있으므로 출력한 커밋을 보관한다.

[공식 ARM64 테스트 프로젝트](https://github.com/littlekernel/lk/blob/master/project/qemu-virt-arm64-test.mk)와 [QEMU 실행 스크립트](https://github.com/littlekernel/lk/blob/master/scripts/do-qemuarm)를 따라가며 LK를 처음 시작한 주체와 LK가 초기화한 서비스를 구분한다. 이 실험에서 셸이 나온 사실로는 BL31에서 LK로 인계했거나 LK가 Linux를 부팅했다는 결론을 낼 수 없다. 이를 주장하려면 해당 플랫폼용 진입 주소, 예외 수준, 인자 전달 규약과 실제 다음 이미지의 실행 증거가 추가로 필요하다.

두 심화 경로는 원문을 참고해 직접 수행할 수 있도록 구성한 선택 과제다. 7절에서 검증한 U-Boot 직행 경로의 결과와 실행 기록을 구별한다.

## 9. 검토 자료와 장애 진단

제출할 때는 커널 버전과 최종 `.config`, 변경한 소스 두 곳, DT 원본과 오버레이, `root.list`, `smoke.py`의 실행 기록을 묶는다. 한계값 800, 400, 비활성화, 값 0의 네 조건에서 드라이버 로그, 준비 행, 첫 명령 결과를 표로 비교한다. 실행한 환경과 아직 실행하지 않은 경로를 구분한다.

| 관찰 | 다음 확인 |
| --- | --- |
| 커널 로그부터 보이지 않는다 | `Image` 경로, `SERIAL_AMBA_PL011_CONSOLE=y`, QEMU의 직렬 포트 배치와 `console=ttyAMA0`를 확인한다. |
| Linux가 시작됐지만 PID 1에서 오류가 난다 | `root.cpio`의 `/init` 실행 권한과 정적 ELF 여부를 확인한다. `bash build.sh root`로 초기 파일시스템을 다시 만든다. |
| 드라이버의 로그가 없다 | 실제로 넘긴 DTB에서 `compatible`과 `status`를 읽고 `out/kernel/drivers/misc/book_limit.o`의 생성을 확인한다. |
| 준비 행까지 왔는데 명령에 응답하지 않는다 | 문장 끝의 LF, 숫자 구간, 127바이트 제한을 확인한다. 부팅 전에 입력을 보내지 않는다. |

## 10. 학습 순서와 설계 근거

- [Bootlin Embedded Linux 교육과정](https://bootlin.com/training/embedded-linux/)과 [BeaglePlay 실습서](https://bootlin.com/doc/training/embedded-linux/embedded-linux-beagleplay-labs.pdf)의 교차 도구와 직렬 콘솔 준비, 부트로더, 커널과 파일시스템 구성 순서를 참고했다. 여기서는 각 산출물을 분리해 먼저 직접 부팅으로 기준을 세운 후 같은 파일로 U-Boot 인계를 비교한다.
- [Bootlin 커널 드라이버 과정](https://bootlin.com/training/kernel/)과 [BeaglePlay 드라이버 실습서 36~38쪽](https://bootlin.com/doc/training/linux-kernel/linux-kernel-beagleplay-labs.pdf#page=36)의 DT 변경, 드라이버 매칭, 장치별 속성 읽기 순서를 참고했다. 가상 장치에서는 `status`와 한계값을 따로 변경해 초기화가 시작되지 않는 경우와 실패하는 경우를 비교한다.
- [Linux 6.12 Kbuild 환경변수](https://docs.kernel.org/6.12/kbuild/kbuild.html)와 [내장 객체 규칙](https://docs.kernel.org/6.12/kbuild/makefiles.html)을 근거로 `O=`별 결과물을 분리하고 드라이버를 `obj-y`에 연결했다.
- [Linux의 DT 사용 모델](https://docs.kernel.org/6.12/devicetree/usage-model.html), [플랫폼 장치와 드라이버](https://docs.kernel.org/6.12/driver-api/driver-model/platform.html), [sysfs 속성](https://docs.kernel.org/6.12/filesystems/sysfs.html)을 바탕으로 장치 발견부터 읽기 전용 정수 노출까지 연결했다.
- [Linux 초기 파일시스템 문서](https://docs.kernel.org/6.12/filesystems/ramfs-rootfs-initramfs.html)와 [ARM64 부팅 규약](https://docs.kernel.org/6.12/arch/arm64/booting.html)에서 초기 프로세스의 역할과 DTB 배치 조건을 확인했다.
- [QEMU virt](https://www.qemu.org/docs/master/system/arm/virt.html), [QEMU 범용 로더](https://www.qemu.org/docs/master/system/generic-loader.html), [U-Boot QEMU ARM 보드](https://docs.u-boot.org/en/latest/board/emulation/qemu-arm.html), [booti 명령](https://docs.u-boot.org/en/latest/usage/cmd/booti.html)을 참고해 두 부팅 경로의 차이와 raw initramfs의 길이를 확인하는 과제를 구성했다.
