"""Read an Unreal Editor AnimSequence and write a new check_motion.py trace."""
import json
import math
from pathlib import Path


def require(ok, message):
    if not ok:
        raise ValueError(message)


def finite(x):
    return type(x) in (float, int) and math.isfinite(x)


def sample(ue, cfg):
    """Evaluate an asset in isolation, including the final pose at t=duration."""
    asset = ue.load_asset(cfg["asset"])
    require(isinstance(asset, ue.AnimSequence), "Expected a valid AnimSequence asset path")
    duration = asset.sequence_length
    rate, loop = cfg["fps"], cfg["loop"]
    require(finite(duration) and duration > 0, "Invalid sequence duration")
    require(finite(rate) and rate > 0 and type(loop) is bool, "Invalid fps or loop flag")
    steps = round(rate * duration)
    require((3 if loop else 1) <= steps <= 100000, "Choose a rate yielding 1–100000 intervals (3+ for loops)")
    names = cfg["joints"]
    require(isinstance(names, list) and names and all(isinstance(n, str) and n for n in names)
            and len(set(names)) == len(names), "List distinct joint names")
    limits = cfg["limits"]
    for key in ["speed_deg_s", "drift_m"] + (["seam_deg", "seam_deg_s"] if loop else []):
        require(finite(limits[key]) and limits[key] >= 0, f"Invalid {key} threshold")
    contacts = cfg.get("contacts", [])
    require(isinstance(contacts, list), "Expected an array of contact windows")
    require(not contacts or cfg.get("fixed_support_space") is True,
            "Confirm a stationary support frame with root travel included before checking drift")
    # Each window has its own anchor, even if the foot re-plants on the next sample.
    windows = []
    for index, contact in enumerate(contacts):
        start, end = contact["start_s"], contact["end_s"]
        require(finite(start) and finite(end) and 0 <= start < end <= duration + 1e-6,
                f"Invalid window {index}")
        first = math.ceil(start * steps / duration - 1e-6)
        last = min(steps, math.floor(end * steps / duration + 1e-6))
        require(first < last, f"Contact {index} needs at least two samples")
        offset = contact["offset_cm"]
        require(isinstance(offset, list) and len(offset) == 3 and all(map(finite, offset)),
                f"Invalid pivot offset for window {index}")
        bone = contact["bone"]
        windows.append((first, last, bone, ue.Vector(*offset), f"{bone}#{index}"))

    options = ue.AnimPoseEvaluationOptions(extract_root_motion=False,
                                           incorporate_root_motion_into_pose=True)
    spaces = ue.AnimPoseSpaces
    frames = []
    for frame in range(steps + 1):
        t = duration * (frame / steps)
        pose = asset.get_anim_pose_at_time(t, options)
        require(pose.is_valid(), f"Cannot evaluate pose at {t}s")
        if frame == 0:
            bones = {str(n): n for n in pose.get_bone_names()}
            missing = (set(names) | {w[2] for w in windows}) - bones.keys()
            require(not missing, f"Unknown bones {sorted(missing)}")
        joints = {}
        for name in names:
            q = pose.get_bone_pose(bones[name], spaces.LOCAL).rotation
            values = [q.x, q.y, q.z, q.w]
            require(abs(math.hypot(*values) - 1) < 0.001, f"Invalid rotation for {name} at {t}s")
            joints[name] = values
        points = {}
        for first, last, bone, pivot, label in windows:
            if first <= frame <= last:
                transform = pose.get_bone_pose(bones[bone], spaces.WORLD)
                p = transform.transform_location(pivot)
                points[label] = [v / 100 for v in (p.x, p.y, p.z)]
        frames.append({"joints": joints, "contacts": points})
    return {"fps": steps / duration, "loop": loop, "limits": limits, "frames": frames,
            "source": {"type": "UE AnimSequence", "asset": cfg["asset"],
                       "requested_fps": rate, "duration_s": duration, "contacts": contacts}}


def export(config_path, output_path):
    """Call from Unreal's Python console. Refuse to overwrite existing output."""
    import unreal

    target = Path(output_path)
    require(target.is_absolute() and target.suffix.lower() == ".json", "Use an absolute .json output path")
    cfg = json.loads(Path(config_path).read_text(encoding="utf-8-sig"))
    trace = sample(unreal, cfg)
    payload = json.dumps(trace, allow_nan=False)
    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open("x", encoding="utf-8") as stream:
        stream.write(payload)
    unreal.log(f"Exported {len(trace['frames'])} samples at {trace['fps']:.6g} Hz to {target}")
