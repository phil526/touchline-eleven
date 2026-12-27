"""Exercise the documented UE exporter path with a stand-in for Editor Python."""
import json
from pathlib import Path
import runpy
import subprocess
import sys
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

HERE = Path(__file__).resolve().parent
GUIDE = (HERE / "references/ue5.md").read_text(encoding="utf-8")
EXAMPLES = [json.loads(block.split("```")[0]) for block in GUIDE.split("```json\n")[1:]]
EXPORTER = runpy.run_path(str(HERE / "scripts/export_ue5.py"))


def vector(x, y, z):
    return SimpleNamespace(x=x, y=y, z=z)


class Pose:
    def __init__(self, t):
        self.t = t

    def is_valid(self):
        return True

    def get_bone_names(self):
        return ["pelvis", "calf_l", "calf_r", "foot_l", "hand_l", "hand_r"]

    def get_bone_pose(self, bone, space):
        if space == "local" and bone != "foot_l":
            return SimpleNamespace(rotation=SimpleNamespace(x=0, y=0.6, z=0, w=0.8))
        if space == "world" and bone == "foot_l":
            # Moves 2 cm during the documented 0.2 s support window.
            return SimpleNamespace(transform_location=lambda v: vector(10*self.t + v.x, 20 + v.y, 5 + v.z))
        raise AssertionError((bone, space))


class Sequence:
    sequence_length = 1.0

    def get_anim_pose_at_time(self, t, options):
        if options.extract_root_motion or not options.incorporate_root_motion_into_pose:
            raise AssertionError("Unexpected root extraction")
        return Pose(t)


class ExportTests(unittest.TestCase):
    def setUp(self):
        self.cfg, self.windows = json.loads(json.dumps(EXAMPLES))
        self.clip = Sequence()
        self.ue = SimpleNamespace(AnimSequence=Sequence, AnimPoseEvaluationOptions=SimpleNamespace,
                                  AnimPoseSpaces=SimpleNamespace(LOCAL="local", WORLD="world"),
                                  load_asset=lambda path: self.clip, Vector=vector, log=lambda msg: None)

    def sample(self):
        return EXPORTER["sample"](self.ue, self.cfg)

    def test_documented_round_trip(self):
        with tempfile.TemporaryDirectory() as folder, patch.dict(sys.modules, unreal=self.ue):
            config = Path(folder) / "clip.json"
            for planted in (False, True):
                trace = Path(folder) / f"trace-{planted}.json"
                if planted:
                    self.cfg.update(fixed_support_space=True, contacts=self.windows)
                config.write_text(json.dumps(self.cfg), encoding="utf-8")
                EXPORTER["export"](config, trace)
                result = subprocess.run([sys.executable, HERE / "scripts/check_motion.py", trace],
                                        capture_output=True, text=True)
                self.assertEqual(result.returncode, int(planted), result.stderr)
                self.assertIn("FAIL drift_m=0.02" if planted else "SKIP drift_m", result.stdout)
                with self.assertRaises(FileExistsError):
                    EXPORTER["export"](config, trace)

    def test_pose_and_pivot_units(self):
        self.cfg.update(fixed_support_space=True, contacts=self.windows)
        frames = self.sample()["frames"]
        self.assertEqual(frames[0]["joints"]["calf_l"], [0, 0.6, 0, 0.8])
        self.assertEqual(frames[6]["contacts"]["foot_l#0"], [0.01, 0.2, 0.0])
        self.assertEqual(frames[18]["contacts"]["foot_l#0"], [0.03, 0.2, 0.0])
        self.assertFalse(frames[5]["contacts"] or frames[19]["contacts"])

    def test_rates_and_true_endpoint(self):
        self.clip.sequence_length = 0.917
        for fps in (30, 60, 120):
            self.cfg.update(loop=True, fps=fps)
            with patch.object(self.clip, "get_anim_pose_at_time", wraps=self.clip.get_anim_pose_at_time) as read:
                trace = self.sample()
                self.assertEqual(read.call_args.args[0], self.clip.sequence_length)
                self.assertAlmostEqual((len(trace["frames"]) - 1) / trace["fps"], self.clip.sequence_length)

    def test_unknown_bone(self):
        self.cfg["joints"].append("missing")
        with self.assertRaisesRegex(ValueError, "Unknown bones"):
            self.sample()

    def test_unconfirmed_travel(self):
        self.cfg.update(contacts=self.windows)
        with self.assertRaisesRegex(ValueError, "stationary support"):
            self.sample()

    def test_window_too_short(self):
        self.windows[0]["end_s"] = 0.1001
        self.cfg.update(fixed_support_space=True, contacts=self.windows)
        with self.assertRaisesRegex(ValueError, "two samples"):
            self.sample()

    def test_invalid_pose(self):
        with patch.object(Pose, "is_valid", return_value=False):
            with self.assertRaisesRegex(ValueError, "Cannot evaluate"):
                self.sample()

    def test_bad_interval(self):
        self.cfg.update(fps=0)
        with self.assertRaisesRegex(ValueError, "fps"):
            self.sample()


if __name__ == "__main__":
    unittest.main()
