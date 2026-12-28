"""학습과 독립 시험에서 사용하는 1 ms 시간축의 관절 모형."""
from .model import LIMIT


RATE = 4       # mrad/ms
TIMEOUT = 150  # ms


class Joint:
    def __init__(self):
        self.pos = 0
        self.tick = 0
        self.cmd = 0
        self.deadline = None

    def set_target(self, value):
        self.cmd = max(-LIMIT, min(LIMIT, value))
        self.deadline = self.tick + TIMEOUT

    def advance(self, ms):
        """다음 ms 구간 중 명령이 살아 있는 구간만 적분한다."""
        if ms < 0:
            raise ValueError("시간은 뒤로 진행할 수 없습니다")
        # MCU의 joint_advance처럼 150번째 틱에서는 HOLD를 먼저 적용한다.
        active = 0 if self.deadline is None else min(ms, self.deadline - self.tick - 1)
        distance = RATE * active
        self.pos += max(-distance, min(distance, self.cmd - self.pos))
        self.tick += ms
        if self.deadline is not None and self.tick >= self.deadline:
            self.deadline = None
            self.cmd = self.pos
            return True  # 이 구간에서 처음 HOLD에 진입했다.
        return False
