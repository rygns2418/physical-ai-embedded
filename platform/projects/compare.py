"""기준·직송·학습·정수 정책의 가상 폐루프를 비교한다. platform에서 실행한다."""
import argparse
import csv
import json
from pathlib import Path
from tempfile import TemporaryDirectory

from policy.model import LIMIT, PERIOD_MS, load, predict
from policy.plant import Joint
from policy.train import STEPS, TEST, collect, fit


# 이름, 에피소드별 목표, 목표당 갱신 횟수, 관측을 한 주기 늦출지 여부
REVERSALS = ((560, -560, 560, -560), (-560, 560, -560, 560))
CASES = (("normal", TEST, STEPS, False),
         ("reverse", REVERSALS, 5, False),
         ("lag40", TEST, STEPS, True))
FIELDS = ("case", "policy", "episode", "time_ms", "goal", "pos", "observed",
          "command", "next_pos", "abs_error", "learned_same_input", "abs_diff")


def integer_command(code, scale, goal, pos):
    """음의 오차도 대칭으로 반올림한다. scale은 홀수라 정확한 절반은 없다."""
    product = code * (goal - pos)
    step = (abs(product) + scale // 2) // scale
    target = pos - step if product < 0 else pos + step
    return min(LIMIT, max(-LIMIT, target))


def simulate(case, command, model):
    _, episodes, steps, lag = case
    for ep, goals in enumerate(episodes):
        joint = Joint()
        previous = joint.pos
        for goal in goals:
            for _ in range(steps):
                tick, pos = joint.tick, joint.pos
                observed = previous if lag else pos
                previous = pos
                value = command(goal, observed)
                reference = predict(model, goal, observed)
                if type(value) is not int or abs(value) > LIMIT:
                    raise ValueError("명령의 형식 또는 범위가 잘못되었습니다")
                joint.set_target(value)
                joint.advance(PERIOD_MS)
                yield (ep, tick, goal, pos, observed, value, joint.pos,
                       abs(goal - joint.pos), reference, abs(value - reference))


def compare(model, bits, cases=CASES, writer=None, verbose=True):
    """지정한 조건 전체의 적합 여부와 재투입용 계수 모델을 반환한다."""
    if not 1 <= bits <= 12:
        raise ValueError("bits는 1~12 범위여야 합니다")
    scale = (1 << bits) - 1
    code = round(model["gain"] * scale)
    restored = dict(model, gain=code / scale)
    policies = (
        ("baseline", lambda g, p: predict({"gain": .25}, g, p)),
        ("direct", lambda g, p: g),
        ("learned", lambda g, p: predict(model, g, p)),
        ("integer", lambda g, p: integer_command(code, scale, g, p)),
    )
    if verbose:
        print(f"gain={model['gain']:.6f} bits={bits} code={code}/{scale}")
        print("case      policy      n    MAE_mrad  peak_diff_mrad")
    passed = code > 0
    for case in cases:
        metrics = {}
        for name, command in policies:
            rows = list(simulate(case, command, model))
            mae = sum(r[-3] for r in rows) / len(rows)
            peak = max(r[-1] for r in rows)
            metrics[name] = (mae, peak)
            if name == "integer":
                for row in rows:
                    if row[5] != predict(restored, row[2], row[4]):
                        raise ArithmeticError("정수 명령과 복원 모델의 출력이 다릅니다")
            if writer:
                writer.writerows((case[0], name, *row) for row in rows)
            if verbose:
                print(f"{case[0]:9s} {name:9s} {len(rows):3d} {mae:11.3f} {peak:15d}")
        delta = abs(metrics["integer"][0] - metrics["learned"][0])
        ok = delta <= 1.0 and metrics["integer"][1] <= 3
        passed = passed and ok
        if verbose:
            print(f"  abs_MAE_change={delta:.3f} mrad  {'PASS' if ok else 'FAIL'}")
    if verbose:
        print("candidate", "PASS" if passed else "FAIL")
    return passed, restored


def get_model(path):
    if path is not None:
        return load(path)
    if Path("policy.json").is_file():
        return load("policy.json")
    # 독립 실행 시에는 같은 교재의 수집·학습 함수를 호출하고 임시 CSV만 정리한다.
    print("policy.json missing, fitting synthetic demonstrations in a temporary folder")
    with TemporaryDirectory() as folder:
        demos = Path(folder) / "demos.csv"
        collect(demos)
        return fit(demos)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", type=Path, help="기본값은 현재 폴더 policy.json")
    parser.add_argument("--bits", type=int, default=8)
    parser.add_argument("--csv", type=Path, help="새 파일에 모든 주기별 측정값 저장")
    parser.add_argument("--export", type=Path, help="통과한 계수를 새 JSON 파일에 저장")
    args = parser.parse_args()
    if not 1 <= args.bits <= 12:
        parser.error("--bits는 1~12 범위여야 합니다")
    outputs = [p.resolve() for p in (args.csv, args.export) if p is not None]
    if any(path.exists() for path in outputs) or len(set(outputs)) < len(outputs):
        parser.error("기존 파일과 겹치지 않는 서로 다른 출력 파일명을 사용하세요")
    model = get_model(args.model)
    if args.csv:
        with args.csv.open("x", encoding="utf-8", newline="") as stream:
            writer = csv.writer(stream)
            writer.writerow(FIELDS)
            passed, restored = compare(model, args.bits, writer=writer)
    else:
        passed, restored = compare(model, args.bits)
    if args.export:
        if not passed:
            parser.error("조건을 만족하지 못해 모델을 내보내지 않았습니다")
        with args.export.open("x", encoding="utf-8") as stream:
            json.dump(restored, stream, indent=2)
            stream.write("\n")
        print("exported", args.export)


if __name__ == "__main__":
    main()
