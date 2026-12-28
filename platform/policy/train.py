"""python3 -m policy.train. 현재 폴더에 시연, 학습 결과와 평가 궤적을 쓴다."""
import argparse
import csv
import json
from pathlib import Path

from .model import PERIOD_MS, load, predict
from .plant import Joint


# 한 에피소드 안에서 목표를 전환한다. 평가용 목표는 수집에 사용하지 않는다.
TRAIN = ((240, -400), (-240, 400), (520, -320), (-520, 320))
TEST = ((600, -600), (-600, 600), (180, -450), (-180, 450))
STEPS = 20
FIELDS = ("episode", "time_ms", "goal_mrad", "pos_mrad", "command_mrad", "next_mrad")


def teacher(goal, pos):
    # 남은 오차의 3/4만큼 목표 쪽으로 이동할 위치를 제시한다.
    return round((pos + 3 * goal) / 4)


def rollout(scenarios, policy):
    for episode, goals in enumerate(scenarios):
        joint = Joint()
        for goal in goals:
            for _ in range(STEPS):
                t, pos = joint.tick, joint.pos
                command = policy(goal, pos)
                joint.set_target(command)
                joint.advance(PERIOD_MS)
                yield episode, t, goal, pos, command, joint.pos


def collect(path):
    with path.open("w", newline="", encoding="utf-8") as out:
        writer = csv.writer(out)
        writer.writerow(FIELDS)
        writer.writerows(rollout(TRAIN, teacher))


def fit(path):
    numerator = denominator = count = 0
    with path.open(encoding="utf-8", newline="") as stream:
        for row in csv.DictReader(stream):
            pos = int(row["pos_mrad"])
            error = int(row["goal_mrad"]) - pos
            action = int(row["command_mrad"]) - pos
            numerator += error * action
            denominator += error * error
            count += 1
    if not denominator:
        raise ValueError("오차가 0인 시연만으로는 이득을 추정할 수 없습니다")
    print(f"train_rows={count} sum_ea={numerator} sum_e2={denominator}")
    return {"kind": "joint_delta_v1", "unit": "mrad", "period_ms": PERIOD_MS,
            "gain": numerator / denominator}


def evaluate(model, path):
    # 동일한 외부 목표로 각각 처음부터 실행한다. 다른 정책의 위치 기록을 재생하지 않는다.
    policies = (
        ("baseline", lambda goal, pos: predict({"gain": .25}, goal, pos)),
        ("learned", lambda goal, pos: predict(model, goal, pos)),
        ("direct", lambda goal, pos: goal),
    )
    with path.open("w", encoding="utf-8", newline="") as out:
        writer = csv.writer(out)
        writer.writerow(("policy",) + FIELDS + ("abs_error_mrad",))
        for name, policy in policies:
            errors = []
            for row in rollout(TEST, policy):
                _, _, goal, _, _, next_pos = row
                err = abs(goal - next_pos)
                errors.append(err)
                writer.writerow((name,) + row + (err,))
            mae = sum(errors) / len(errors)
            hits = sum(e <= 5 for e in errors)
            print(f"{name:8} MAE={mae:.3f} mrad within_5={hits}/{len(errors)}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=Path("."))
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    demos, model_file = args.out / "demos.csv", args.out / "policy.json"
    collect(demos)
    model = fit(demos)
    model_file.write_text(json.dumps(model, indent=2) + "\n", encoding="utf-8")
    deployed = load(model_file)
    print(f"gain={deployed['gain']:.6f} first_command={predict(deployed,600,0)} mrad")
    evaluate(deployed, args.out / "evaluation.csv")
    # 의도적인 통신 중단. 800 mrad에 닿기 전에 명령이 만료되어야 한다.
    joint = Joint()
    joint.set_target(800)
    for t in (149, 150, 200):
        joint.advance(t - joint.tick)
        mode = "HOLD" if joint.deadline is None else "ACTIVE"
        print(f"t={t} ms pos={joint.pos} mrad mode={mode}")


if __name__ == "__main__":
    main()
