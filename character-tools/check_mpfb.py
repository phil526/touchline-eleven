import bpy
import addon_utils
from importlib import import_module

module = "bl_ext.user_default.mpfb"
if not addon_utils.check(module)[1]:
    raise RuntimeError("Blender could not load MPFB")
service = import_module(module + ".services.humanservice").HumanService
mesh = service.create_human()
rig = service.add_builtin_rig(mesh, "game_engine")
assert len(rig.data.bones) and len(mesh.vertex_groups)
print("MPFB OK", len(rig.data.bones), "bones", len(mesh.data.vertices), "vertices")

# Check the animation targets against live Blender bones, without importing a
# second character or assuming that matching names imply matching rest poses.
import json
import struct
from pathlib import Path

library = Path(__file__).resolve().parent / "vendor" / "handcraft" / "library"
catalog = json.loads((library / "catalog.json").read_text())
assert len(catalog["takes"]) == 64 and catalog["rate"] == 60
with (library / "hands.glb").open("rb") as file:
    magic, version, _, size, kind = struct.unpack("<4sIII4s", file.read(20))
    assert (magic, version, kind) == (b"glTF", 2, b"JSON")
    gltf = json.loads(file.read(size))
clips = {a["name"]: a for a in gltf["animations"]}
for side in ("l", "r"):
    targets = set()
    for suffix in ("", "_wrist"):
        clip = clips[f"Catch_{side}{suffix}"]
        targets.update(gltf["nodes"][c["target"]["node"]]["name"] for c in clip["channels"])
    assert len(targets) == 16
    missing = targets.difference(rig.data.bones.keys())
    if missing:
        raise RuntimeError(f"Missing Handcraft bones: {sorted(missing)}")
    print(f"Catch_{side} OK: {len(targets)} joint names match")
