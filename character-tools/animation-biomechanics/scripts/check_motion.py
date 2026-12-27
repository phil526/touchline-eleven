"""Check one fixed-rate pose trace. See SKILL.md for the JSON format."""
import json
import math
import sys
from pathlib import Path


def require(condition, message):
    if not condition:
        raise ValueError(message)


def number(value):
    return type(value) in (float, int) and math.isfinite(value)


def vector(value, length, label):
    require(isinstance(value, list) and len(value) == length and all(map(number, value)),
            f"{label} needs {length} finite coordinates")
    if length == 4:
        norm = math.hypot(*value)
        require(abs(norm - 1) < 0.001, f"{label} needs a unit quaternion")
        return [v / norm for v in value]
    return value


def rotation_delta(a, b):
    """Shortest rotation vector in degrees in the parent frame, b * inverse(a)."""
    x, y, z, w = a
    i, j, k, r = b
    v = (w*i - r*x + y*k - z*j,
         w*j - r*y + z*i - x*k,
         w*k - r*z + x*j - y*i)
    sine = math.hypot(*v)
    if sine == 0:
        return (0, 0, 0)
    dot = x*i + y*j + z*k + w*r
    angle = 2 * math.degrees(math.atan2(sine, abs(dot)))
    return tuple((c / sine) * (-angle if dot < 0 else angle) for c in v)


def measure(data):
    require(isinstance(data, dict), "Expected a JSON object")
    fps, loop, frames = data["fps"], data["loop"], data["frames"]
    require(number(fps) and fps > 0 and type(loop) is bool, "Invalid fps or loop flag")
    require(isinstance(frames, list) and len(frames) >= (4 if loop else 2), "Too few frames")
    limits = data["limits"]
    metrics = ["drift_m", "speed_deg_s"]
    if loop:
        metrics.extend(["seam_deg", "seam_deg_s"])
    for key in metrics:
        require(number(limits[key]) and limits[key] >= 0, f"Invalid limit for {key}")
    peaks = {}

    def record(metric, value, name, index):
        require(math.isfinite(value), f"Invalid {metric}")
        if metric not in peaks or value > peaks[metric][0]:
            peaks[metric] = (value, name, index)

    anchors = {}
    poses = []
    for index, frame in enumerate(frames):
        contacts, joints = frame["contacts"], frame["joints"]
        require(isinstance(contacts, dict) and isinstance(joints, dict) and joints,
                f"Invalid contacts or joints at frame {index}")
        for name in anchors.keys() - contacts.keys():
            del anchors[name]
        for name, point in contacts.items():
            vector(point, 3, f"frame {index} contact {name}")
            if name in anchors:
                record("drift_m", math.dist(anchors[name], point), name, index)
            else:
                anchors[name] = point
        pose = {name: vector(q, 4, f"frame {index} joint {name}") for name, q in joints.items()}
        if poses:
            require(pose.keys() == poses[0].keys(), f"Joint set changed at frame {index}")
            for name, q in pose.items():
                angle = math.hypot(*rotation_delta(poses[-1][name], q))
                record("speed_deg_s", angle * fps, name, index)
        poses.append(pose)

    if loop:
        for name, first in poses[0].items():
            last = poses[-1][name]
            incoming = rotation_delta(poses[-2][name], last)
            outgoing = rotation_delta(first, poses[1][name])
            record("seam_deg", math.hypot(*rotation_delta(last, first)), name, len(poses)-1)
            record("seam_deg_s", math.dist(incoming, outgoing) * fps, name, len(poses)-1)
    return {key: peaks.get(key) for key in metrics}


def main(path):
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    failed = False
    for key, peak in measure(data).items():
        if peak is None:
            print(f"SKIP {key}: no consecutive planted samples")
            continue
        value, name, index = peak
        limit = data["limits"][key]
        failed |= value > limit
        status = "FAIL" if value > limit else "PASS"
        print(f"{status} {key}={value:.6g} limit={limit} {name} frame={index} "
              f"time={index / data['fps']:.4f}s")
    return int(failed)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Usage: python3 check_motion.py trace.json")
    try:
        sys.exit(main(sys.argv[1]))
    except (OSError, ValueError, KeyError, TypeError, OverflowError) as exc:
        print(f"Invalid trace: {exc}", file=sys.stderr)
        sys.exit(2)
