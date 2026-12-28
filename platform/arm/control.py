"""The outer position loop and a sampled model of an active Zephyr axis."""
from math import isfinite

PERIOD = 40        # ms
TRAVEL = 800       # Linux DT setting, mrad
SLEW = 4           # Zephyr maximum position increment per ms
EXPIRY = 150       # start of HOLD


def limit(x):
    if not isfinite(x):
        raise ValueError("finite command required")
    return max(-TRAVEL, min(TRAVEL, round(x)))


def advance(position, target, ms=PERIOD):
    """One accepted command, no refresh in this interval. HOLD precedes tick 150."""
    if ms < 0 or not isinstance(ms, int):
        raise ValueError("integer ms >= 0 required")
    distance = SLEW * min(ms, EXPIRY - 1)
    return position + max(-distance, min(distance, limit(target) - position))


def feedback(ref, last, gain=0.65):
    """Position command, using the previous reply. This is not a motor torque."""
    return limit(last + gain * (ref - last))


def response(goal=600, gain=0.65, period=PERIOD, n=16):
    pos = seen = 0
    for k in range(n):
        sent = feedback(goal, seen, gain)
        yield k * period, seen, sent, pos
        seen, pos = pos, advance(pos, sent, period)


if __name__ == "__main__":
    print("ms previous_mrad command_mrad reply_mrad")
    for row in response():
        print(*row)
