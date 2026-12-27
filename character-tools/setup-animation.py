"""Install or verify one project-local skill for Codex and Claude Code."""
import argparse
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("action", choices=("install", "check"))
args = parser.parse_args()
root = Path(__file__).resolve().parent
name = "animation-biomechanics"
pending = {}
for client in (".agents", ".claude"):
    for relative in ("SKILL.md", "scripts/check_motion.py"):
        data = (root / name / relative).read_bytes()
        target = root / client / "skills" / name / relative
        if target.resolve() != target:
            raise SystemExit(f"Unexpected link at {target}")
        if not target.exists() and args.action == "install":
            pending[target] = data
        elif not target.is_file() or target.read_bytes() != data:
            raise SystemExit(f"Missing or modified {target}. No edits overwritten.")
for target, data in pending.items():
    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open("xb") as stream:
        stream.write(data)
print(f"Verified {name} for .agents/skills and .claude/skills")
