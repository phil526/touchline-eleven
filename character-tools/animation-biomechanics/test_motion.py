"""Exercise the public CLI using the example in SKILL.md and injected faults."""
import json
import math
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

HERE = Path(__file__).resolve().parent


def bend(degrees):
    half = math.radians(degrees / 2)
    return [math.sin(half), 0, 0, math.cos(half)]


class MotionTests(unittest.TestCase):
    def setUp(self):
        example = (HERE / "SKILL.md").read_text(encoding="utf-8").split("```json\n")[1].split("```")[0]
        self.data = json.loads(example)
        self.frames = self.data["frames"]

    def check(self, expected, message):
        with tempfile.TemporaryDirectory() as directory:
            trace = Path(directory) / "trace.json"
            trace.write_text(json.dumps(self.data), encoding="utf-8")
            result = subprocess.run([sys.executable, HERE / "scripts/check_motion.py", trace],
                                    capture_output=True, text=True)
            output = result.stdout + result.stderr
            self.assertEqual(result.returncode, expected, output)
            self.assertIn(message, output)

    def test_sample(self):
        self.check(0, "PASS drift_m")

    def test_equivalent_quaternion_sign(self):
        self.frames[1]["joints"]["knee"] = [0, 0, 0, -1]
        self.check(0, "PASS speed_deg_s=0")

    def test_cumulative_slide(self):
        for i, frame in enumerate(self.frames):
            frame["contacts"]["left"][0] = i * 0.01
        self.check(1, "FAIL drift_m=0.03")

    def test_replant(self):
        self.frames[1]["contacts"] = {}
        for frame in self.frames[2:]:
            frame["contacts"]["left"][0] = 1
        self.check(0, "PASS drift_m=0")

    def test_no_support(self):
        for frame in self.frames:
            frame["contacts"] = {}
        self.check(0, "SKIP drift_m")

    def test_snap_at_multiple_rates(self):
        self.data["loop"] = False
        self.frames[1]["joints"]["knee"] = bend(45)
        for fps in (30, 60, 120):
            self.data["fps"] = fps
            self.check(1, f"FAIL speed_deg_s={45 * fps}")

    def test_pose_seam(self):
        self.frames[-1]["joints"]["knee"] = bend(3)
        self.check(1, "FAIL seam_deg=3")

    def test_velocity_reversal(self):
        for frame in self.frames[1:3]:
            frame["joints"]["knee"] = bend(2)
        self.check(1, "FAIL seam_deg_s=240")

    def test_invalid_rotation(self):
        self.frames[1]["joints"]["knee"] = [0, 0, 0, 0]
        self.check(2, "unit quaternion")

    def test_invalid_sample(self):
        self.frames[2]["contacts"]["left"][1] = math.nan
        self.check(2, "finite coordinates")


if __name__ == "__main__":
    unittest.main()
