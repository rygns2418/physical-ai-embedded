"""Shared offline/browser experiment for a three-waypoint assignment."""
from .geometry import plan
from .motion import teacher, rollout
from .learn import predictor, expand, compress, fit, collect, TRAIN


def experiment(points, steps=24):
    try:
        schedule = plan(points, steps)
    except ValueError:
        return {"error": "기준 경로가 팔의 작업 범위를 벗어납니다. 점 사이의 직선도 두 관절의 ±800 mrad 범위 안에 놓이도록 조정하세요."}

    def samples(act):
        return [[r[1], round(r[2], 6), round(r[3], 6), *r[6:10],
                 *[round(v, 7) for v in r[10:]]] for r in rollout(schedule, act)]

    policy = predictor(expand(compress(fit(collect(TRAIN)))))
    return {"control": samples(teacher), "edge": samples(policy)}