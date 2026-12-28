"""표준 라이브러리만 사용하는 관절 위치 정책. 입력과 출력의 단위는 mrad다."""
import json
import math


LIMIT = 800
PERIOD_MS = 40


def load(path):
    with open(path, encoding="utf-8") as stream:
        model = json.load(stream)
    if not isinstance(model, dict) or model.get("kind") != "joint_delta_v1":
        raise ValueError("joint_delta_v1 모델이 필요합니다")
    if model.get("unit") != "mrad" or model.get("period_ms") != PERIOD_MS:
        raise ValueError("단위는 mrad, 정책 주기는 40 ms여야 합니다")
    gain = model.get("gain")
    if type(gain) not in (float, int) or not 0 < gain <= 1:
        raise ValueError("이 실습에서 허용하는 이득 범위는 0 < gain <= 1입니다")
    return model


def predict(model, goal, pos):
    """목표와 현재 위치로부터 다음 절대 위치 명령을 계산한다."""
    if not math.isfinite(goal) or not math.isfinite(pos):
        raise ValueError("유한한 위치 값이 필요합니다")
    target = pos + model["gain"] * (goal - pos)
    return max(-LIMIT, min(LIMIT, round(target)))
