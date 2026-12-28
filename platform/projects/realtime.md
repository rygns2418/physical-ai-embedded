# 실시간 제어와 통신 장애 복구

상위 컴퓨터는 40 ms마다 명령을 보내고 MCU는 1 ms마다 위치를 갱신한다. 한 건의 지연과 통신 단절을 로그로 구분하고 복구 후의 위치 오차를 검증한다.

## 1. 실험 환경과 가설

Ubuntu 24.04 또는 WSL2의 platform 폴더에서 시작한다. 기록 분석에는 Python 표준 라이브러리만 쓴다. 직접 실행하려면 mcu와 linux 안내서에 따라 Zephyr와 ARM64 리눅스를 빌드한다. run.py가 두 QEMU의 UART를 중계한다. 관절은 MCU 안의 위치 변수다.

04단원 타이머와 05단원 우선순위 역전으로 지연을 분석한다. 10단원 마감 판정, 11단원 순번 검사, 12단원 위치 오차를 18단원의 인수 시험으로 묶는다.

## 2. 기록부터 읽고 직접 재현한다

```sh
python3 inspect_trace.py samples/baseline.csv samples/alternate.csv
python3 -m policy.train
python3 run.py --trace normal.csv
python3 inspect_trace.py normal.csv
```

첫 줄은 제공된 기록만 읽는다. baseline의 첫 명령은 1,200 mrad이고 리눅스가 800 mrad로 제한한다. MCU는 276 ms에 수용하고 중복된 순번 1을 거부한 뒤 426 ms에 HOLD를 보낸다. 첫 149회에 4 mrad씩 움직여 596 mrad가 된다. alternate의 목표 상한은 400 mrad라서 만료 전에 도달한다. 두 기록 모두 유지 시점의 목표와 위치가 같지만 만료 전 경로는 다르다.

## 3. 조건별 동작 비교

| 시험 | 바꿀 조건 | 판정할 값 |
| --- | --- | --- |
| 만료와 복구 | 첫 명령 뒤 중복만 보내고 대기 | STALE 1회, MCU 시간 150 ms 뒤 HOLD 1회, 순번 2로 복구 |
| 우선순위 | 05-03의 상속 끔과 켬을 재생 | 높은 우선순위 작업의 잠금 대기가 8틱에서 3틱으로 감소 |
| 지터 | 순번 10에만 전달 지연 55 ms 추가 | 호스트 왕복 40 ms 초과를 검출하고 추가 HOLD 여부 기록 |
| 기록 결함 | 유지 위치 두 필드를 같은 오답으로 변경 | 아래 추가 검사에서 위치 불일치를 검출 |
| 추종 성능 | 목표 0, 600, −600, 0 mrad를 차례로 요청 | 각 16개 응답 중 마지막 위치가 제한된 목표와 8 mrad 이내 |

우선순위 시험은 별도 스케줄러 모형이다. 틱의 길이를 정하지 않은 상태에서 5틱의 차이를 실제 시스템의 5 ms 개선으로 보고하지 않는다.

## 4. 직접 구현할 결함 주입기

run.py를 delayed.py로 복사한다. Bench.result에서 AP의 C 명령을 MCU로 보내는 줄 직전에 같은 들여쓰기로 다음 코드를 넣는다. 숫자 뒤 공백까지 비교해 순번 100과 구분한다.

```python
if line.startswith("C 10 "):
    time.sleep(0.055)
```

```sh
python3 delayed.py --trace delayed.csv
python3 inspect_trace.py normal.csv delayed.csv
```

지연을 넣은 위치는 호스트 중계 단계다. 앞 명령부터의 간격이 약 40 + 55 = 95 ms라면 40 ms 왕복 기준을 어겨도 MCU 만료까지 여유가 있다. 실제 간격은 이전 명령과 이번 명령의 MCU tick 차이로 확인한다. 운영체제 대기까지 겹쳐 추가 HOLD가 발생하면 실패 로그를 보존하고 최초로 예상과 달라진 행을 찾는다.

WSL2에서 두 QEMU로 한 번 실행한 기록에서는 순번 10의 왕복이 981.264−924.578 = 56.686 ms였다. MCU 수용 간격은 886−786 = 100 ms였다. 64건 중 한 건이 40 ms를 넘겼고 추가 HOLD는 없었다.

## 5. 기존 검사기가 놓치는 오답을 만든다

목표와 위치가 일치해도 둘 다 틀릴 수 있다. 정상 실행 후 아래 주석을 해제해 두 값을 0으로 바꾼 시험이 실패하는지 확인한다. 원본 CSV는 유지한다.

```python
import csv
from pathlib import Path

for name in ("baseline", "alternate"):
    with Path(f"samples/{name}.csv").open(encoding="utf-8") as source:
        rows = list(csv.reader(source))
    data = [s.split() for _, src, s in rows if src == "MCU" and s.startswith("S ")]
    first, hold, recovery = data[:3]
    assert first[1] == "1" and first[3] == "0"
    assert hold[1] == "1" and hold[5] == "HOLD" and recovery[1] == "2"
    elapsed = int(hold[4]) - int(first[4])
    assert elapsed == 150
    expected = min(int(first[2]), 4 * (elapsed - 1))
    # hold[2:4] = ["0", "0"]
    assert int(hold[2]) == int(hold[3]) == expected
    print(name, elapsed, expected)
```

## 6. 복구 동작 분석

- 기준·지연 실행을 각각 세 번 반복해 매번 다른 파일에 저장한다. 한 실행의 왕복 64건 중 최댓값과 40 ms 초과 건수, 네 구간 끝 오차, 만료 전후 순번을 표로 정리한다. 복구 코드를 수정하기 전후의 차이가 가장 큰 사례를 찾아 그 이유를 설명해 보자.
- 실물 시험은 NUCLEO-F103RB를 기록한 뒤 run.py에 --serial /dev/ttyACM0 --trace board.csv를 추가한다. 포트명은 실제 경로로 바꾸고 안내에 따라 RESET을 누른다. 리눅스는 QEMU에서 실행한다.
- 면접에서 “SYSTEM PASS면 실시간성이 입증됐나요?”라는 질문에 답한다. 기능 판정이 통과해도 40 ms 초과가 남을 수 있는 행을 제시한다. 서로 다른 시계의 절대값을 뺀 결과, 관측한 최댓값을 보장값으로 바꾼 주장, 실제 모터 정지를 검증했다는 결론은 수정한다.
