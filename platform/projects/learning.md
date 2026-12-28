# 모방학습과 엣지 추론

평균 오차가 작아도 방향을 바꿀 때 명령이 크게 달라진다면 배포해도 될까? PC에서 Python 3.10 이상으로 허용 오차를 만족하는 최소 계수 비트 수를 고르는 함수를 구현한다.

## 1. 학습 결과를 재현한다

`platform/`에서 실행한다. 첫 명령은 시연과 모델, 평가 CSV를 다시 생성한다. 모델이 없으면 비교 프로그램이 임시로 학습한다.

```bash
python3 -m policy.train
python3 -m projects.compare --bits 4
python3 -m projects.compare --bits 8 --csv trial8.csv
```

15단원의 운동 모형을 적용한 관절은 1 ms마다 최대 4 mrad 이동한다. 첫 40 ms의 명령은 180 mrad, 다음 위치는 160 mrad다. 16단원 행동 복제의 정답을 `policy/train.py`에서 확인한다.

## 2. 같은 조건을 네 정책에 적용한다

기준 정책은 이득 0.25, 학습 정책은 약 0.750020을 쓰며 직송은 목표를 그대로 보낸다. 17단원의 양자화를 적용해 D = 2ᵇ − 1, c = round(이득 × D)로 정한다. 정수 정책은 현재 위치에 오차 × c / D를 반올림해 더한다.

각 주기 끝의 평균 절대 위치 오차(MAE)를 mrad로 비교한다.

| 조건 | 변경한 요인 | 기준 | 직송 | 학습 | 8비트 |
| --- | --- | --- | --- | --- | --- |
| normal | 독립 목표, 800 ms 유지 | 113.362 | 71.375 | 73.287 | 73.362 |
| reverse | ±560 mrad로 200 ms마다 반전 | 418.150 | 436.000 | 428.800 | 428.800 |
| lag40 | normal에서 관측만 40 ms 지연 | 187.750 | 71.375 | 77.787 | 77.938 |

각 정책은 자신이 만든 위치를 다시 관측한다. `peak_diff_mrad`는 같은 목표와 관측을 학습 정책에도 넣어 구한 최대 명령 차이다. 이렇게 계수 변환의 영향만 분리한다.

## 3. 비트 수를 선택하는 함수를 작성한다

`projects/compare.py`의 `main` 위에 함수를 완성한다. normal과 reverse로 후보를 정하고 lag40으로 검증한다.

```python
def choose_width(model):
    for bits in range(1, 13):
        passed, candidate = compare(model, bits, CASES[:2], verbose=False)
        # 통과한 첫 비트 수와 모델을 반환한다.
    # 후보가 없을 때의 동작을 정한다.
```

`main`에서 모델을 읽은 뒤 `print(choose_width(model))`을 추가하고 비교 프로그램을 다시 실행한다. 각 조건에서 정수화 전후의 MAE 차이 절댓값은 1 mrad 이하, 최대 명령 차이는 3 mrad 이하여야 한다. 4비트는 normal에서 각각 0.263과 20으로 탈락한다. 선택한 값보다 한 단계 작은 후보의 실패 행을 찾는다.

## 4. 플랫폼에 재투입하고 검토한다

8을 선택한 값으로 바꾼다. 세 조건을 통과하면 계수를 c/D로 복원해 새 파일에 저장한다.

```bash
python3 -m projects.compare --bits 8 --csv chosen.csv --export chosen.json
python3 -c "from policy.model import load,predict; print(predict(load('chosen.json'),600,0))"
```

QEMU가 준비되면 `python3 run.py --model chosen.json --trace chosen_trace.csv`로 18단원 통합 시험을 반복한다. 정수 전용 칩의 속도와 전력은 별도 측정한다.

- 저장한 모델을 다시 불러와 운전 조건별로 몇 비트가 필요한지 표로 정리한다. 오차가 크게 벌어진 한 주기를 골라 목표·관측·두 명령을 나란히 놓고 차이의 원인을 찾아보자.
- 검토 질문에 답한다. 관측을 늦춰도 직송 결과가 같은 이유는 무엇인가? 반전 조건에서 변환 검사를 통과해도 추종 성능 자체를 승인하기 어려운 이유는 무엇인가?
