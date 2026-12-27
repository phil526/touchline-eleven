"""Install or verify one project-local skill for Codex and Claude Code."""
import argparse
import hashlib
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("action", choices=("install", "check"))
args = parser.parse_args()
root = Path(__file__).resolve().parent
name = "animation-biomechanics"
# Only the original published skill may be upgraded in place. Preserve custom edits.
previous = "ecab414968e4eebacf88bdf03ab56941bfc4a1d2d9ad2881c36a8ced95946fc4"
pending = {}
upgrades = []
for client in (".agents", ".claude"):
    for relative in ("SKILL.md", "scripts/check_motion.py", "references/ue5.md", "scripts/export_ue5.py"):
        data = (root / name / relative).read_bytes()
        target = root / client / "skills" / name / relative
        if target.resolve() != target:
            raise SystemExit(f"Unexpected link at {target}")
        if not target.exists() and args.action == "install":
            pending[target] = data
        elif not target.is_file() or target.read_bytes() != data:
            if (args.action == "install" and relative == "SKILL.md" and target.is_file()
                    and hashlib.sha256(target.read_bytes().replace(b"\r\n", b"\n")).hexdigest() == previous):
                upgrades.append((target, data))
            else:
                raise SystemExit(f"Missing or modified {target}. No edits overwritten.")
for target, data in pending.items():
    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open("xb") as stream:
        stream.write(data)
for target, data in upgrades:
    target.write_bytes(data)
print(f"Verified {name} for .agents/skills and .claude/skills")
