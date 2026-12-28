"""The same reference and policy interface is used for simulation and the board pair."""
from math import dist
from .control import advance, feedback, PERIOD
from .geometry import chain, inverse, HOME, plan

HEADER = ("step", "segment", "ref_x_mm", "ref_y_mm", "last1", "last2",
          "cmd1", "cmd2", "pos1", "pos2", "x_mm", "y_mm", "error_mm")


def teacher(xy, last):
    return tuple(feedback(ref, obs) for ref, obs in zip(inverse(xy), last))


def rollout(schedule, policy=teacher, device=None):
    pos = seen = HOME
    for k, (segment, ref) in enumerate(schedule):
        cmd = policy(ref, seen)
        # The response describes the position when the command is accepted,
        # before motion toward the newly accepted target.
        if device is not None:
            pos = device.exchange(cmd)
        tip = chain(pos)[1]
        yield (k, segment, *ref, *seen, *cmd, *pos, *tip, dist(ref, tip))
        seen = pos
        if device is None:
            pos = tuple(advance(p, t) for p, t in zip(pos, cmd))


def summary(rows):
    ends = {r[1]: r[-1] for r in rows}
    return [round(e, 3) for e in ends.values()], round(max(r[-1] for r in rows), 3)


if __name__ == "__main__":
    result = list(rollout(plan()))
    print("period_ms", PERIOD, "samples", len(result))
    print("end_errors_mm, peak_error_mm", summary(result))
