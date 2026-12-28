"""python3 -m unittest -v policy.test_policy"""
import csv
import io
import json
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path

from .model import load, predict
from .plant import Joint
from .train import TRAIN, TEST, collect, evaluate, fit


class PolicyTests(unittest.TestCase):
    def test_training_and_evaluation(self):
        with tempfile.TemporaryDirectory() as tmp, redirect_stdout(io.StringIO()):
            folder = Path(tmp)
            collect(folder / "demos.csv")
            model = fit(folder / "demos.csv")
            path = folder / "policy.json"
            path.write_text(json.dumps(model), encoding="utf-8")
            deployed = load(path)
            self.assertAlmostEqual(deployed["gain"], .75, places=4)
            self.assertEqual(predict(deployed, 600, 0), 450)
            self.assertEqual(predict(deployed, -600, 0), -450)
            self.assertTrue(set(sum(TRAIN, ())).isdisjoint(sum(TEST, ())))
            evaluate(deployed, folder / "evaluation.csv")
            with (folder / "evaluation.csv").open(encoding="utf-8") as stream:
                rows = list(csv.DictReader(stream))
            self.assertEqual(len(rows), 480)
            for policy in ("baseline", "direct", "learned"):
                runs = [row for row in rows if row["policy"] == policy]
                self.assertEqual(len(runs), 160)
                for row in runs:
                    if row["time_ms"] == "0":
                        self.assertEqual(row["pos_mrad"], "0")
                    self.assertLessEqual(abs(int(row["next_mrad"]) - int(row["pos_mrad"])), 160)
            model["unit"] = "rad"
            path.write_text(json.dumps(model), encoding="utf-8")
            with self.assertRaises(ValueError):
                load(path)

    def test_command_limits(self):
        for sign in (-1, 1):
            self.assertEqual(predict({"gain": 1}, 999 * sign, 0), 800 * sign)
        with self.assertRaises(ValueError):
            predict({"gain": 1}, float("nan"), 0)

    def test_hold_and_recovery(self):
        joint = Joint()
        joint.set_target(800)
        self.assertFalse(joint.advance(149))
        self.assertEqual(joint.pos, 596)
        self.assertTrue(joint.advance(1))
        self.assertFalse(joint.advance(50))
        self.assertEqual((joint.cmd, joint.pos), (596, 596))
        joint.set_target(-600)
        joint.advance(40)
        self.assertEqual(joint.pos, 436)

    def test_renewal_and_late_update(self):
        joint = Joint()
        joint.set_target(-800)
        joint.advance(100)
        joint.set_target(-800)
        self.assertFalse(joint.advance(50))
        self.assertEqual(joint.pos, -600)
        joint.set_target(800)
        self.assertTrue(joint.advance(200))
        self.assertEqual(joint.pos, -4)


if __name__ == "__main__":
    unittest.main()
