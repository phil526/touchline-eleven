# Claude Code handoff for 3D game development

## Unreal Engine 5 for Dons of London

Open the [UE5 module](animation-biomechanics/references/ue5.md) with the [shared skill](animation-biomechanics/SKILL.md). The module includes a pavement and kerb trial, a [sequence exporter](animation-biomechanics/scripts/export_ue5.py) and diagnostics. No game assets or MetaHuman downloads are included.

Use the [fresh checkout instructions below](#3d-animation-and-biomechanics) or update an existing clean toolkit checkout on `character-tools` with `git pull --ff-only`. From its `character-tools` subdirectory run the following commands with Python 3.10 or later. On Windows, `py -3` can replace `python3`.

```bash
python3 setup-animation.py install
python3 setup-animation.py check
python3 -m unittest discover -s animation-biomechanics -p "test_*.py"
```

The installer upgrades the original unmodified skill and preserves custom edits. Start a new session in the toolkit subdirectory or give your assistant the guide paths alongside your Unreal checkout. Codex uses `$animation-biomechanics`. Claude Code uses `/animation-biomechanics`. The exporter runs inside Unreal Editor and targets the UE 5.6 Python API. The automated suite uses synthetic traces and a simulated Editor API. Verify the project version and run an Editor smoke test before relying on its measurements.

### Claude review prompt for Unreal

> Use /animation-biomechanics and its UE5 module to review Dons of London. Locate the Unreal .uproject and confirm the engine version, player skeleton, animation graph and movement owner. If only the web version is available, report the missing Unreal checkout. Start with the walk, sprint, kerb, turn and stop route. Compare an isolated sequence with actual gameplay. Report measured and skipped checks separately, including foot contact, joint limits, upper-body timing, loop continuity and crowd frame cost. Recommend the smallest useful change. Keep this first review read-only for game assets.

## 3D Animation and Biomechanics

Use the [shared skill](animation-biomechanics/SKILL.md) for 3D movement, retargeting and animation reviews. Claude Code and Codex use the same guide and checker. With read-only access, open the guide directly and use its seven steps. Report which checks you could run.

For Claude Code, use a separate checkout of the public `character-tools` branch. Skip the clone if you already have the current branch and enter its `character-tools` subdirectory. Only Python 3.10+ is needed after checkout.

```bash
git clone --depth 1 --single-branch --branch character-tools https://github.com/phil526/touchline-eleven.git touchline-motion
cd touchline-motion/character-tools
python3 setup-animation.py install
python3 setup-animation.py check
python3 animation-biomechanics/test_motion.py
```

Open a fresh Claude Code session in that subdirectory. Invoke `/animation-biomechanics` in Claude Code or `$animation-biomechanics` in Codex. These skills are project-local. To work from another game checkout, point the assistant to the shared SKILL.md and its adjacent scripts directory. The installer preserves existing edits. If it reports a mismatch, compare and back up the local copies before updating.

### First review prompt

> Use /animation-biomechanics to review Touchline Eleven's sprint, change of direction and shot. Read client/animation.js and tests/animation.test.js in the game checkout. Document the movement references, gait settings and joint limits. Check support-foot contact, hip recovery, torso balance, head stability and arm timing. Compare a steady sprint loop at 30, 60 and 120 Hz separately from the cut and strike. Report measured errors, skipped checks and the smallest useful improvement. Keep the game unchanged during review.

The ten base checker tests use synthetic data. For real motion, export final rig samples as described in the guide. Run `python3 animation-biomechanics/scripts/check_motion.py output/sprint.json`. Exit codes are 0 for no measured violations, 1 for a limit violation and 2 for invalid input. Review SKIP lines separately. Keep captures local. No NVIDIA, Blender, editor pairing or character pack setup is required for this skill.

## Set up the NVIDIA skills

Use the **character-tools** branch of **phil526/touchline-eleven**. If you already have this branch, enter its character-tools directory. For a new installation, use a fresh directory and run the following commands. This leaves any existing game checkout alone.

```bash
git clone --depth 1 --single-branch --branch character-tools https://github.com/phil526/touchline-eleven.git touchline-visual-tools
cd touchline-visual-tools/character-tools
bash setup-nano.sh
python3 nano/install.py check
node nano/check.cjs --render
```

The last check needs Chromium. Review [dependencies and usage](nano/README.md) if it is unavailable. Open Claude Code in the directory containing this file and start a new session after installation. Confirm the project skills appear. Report any missing tools and checks that did not run.

* Use `/game-visuals` for interactive Three.js or WebGL work. Start with a separate Night Sortie thruster test or a Touchline Eleven replay camera.
* Use `/nano-code2video` explicitly for a standalone cinematic. The upstream skill and capture assets are installed together.
* Use `/nano-coding` only for an explicitly requested, bounded refactor.
* Browse `vendor/code2video-nano/index.html` for all 46 example versions. Treat them as references. Keep generated outputs local.

The installation is scoped to this toolkit. For a different game, open the toolkit as a working directory or consult the [interactive guide](nano/game-visuals/SKILL.md) directly. Keep tests, gameplay, input, network authority and licensing records intact. No game changes are required for setup.

## Existing character tools

Read README.md. Run commands from the directory containing this file. For the separate character tools, run `bash setup.sh` if vendor/mpfb2, vendor/handcraft or vendor/humanoit is missing. Run `bash verify.sh` to check an existing character installation. These tools are independent of the game build. Keep optional Epic character data excluded, and leave AI editor access unpaired unless the user starts pairing.

For a football goalkeeper prototype, start with `bash blender.sh -b -P check_mpfb.py`. This checks a real MPFB game_engine skeleton against Handcraft's Catch_l, Catch_r and wrist layers. Name compatibility alone does not establish correct motion. Fit the rest axes and hand size, then inspect ball contact at catch and release. Keep the existing gameplay ball authoritative.

Touchline Eleven's existing close-up hands are procedural geometry. A new joint-driven hand needs its own skinning. Test one isolated keeper before proposing changes to match rendering. Compare size, load time and frame time against the current implementation. Preserve the distant player models. Do not ship the complete animation bank to the browser when a few clips suffice.

Keep derived work under output/ until approved for a game. Record tool revisions, asset rights, export settings, joint mapping and test results for the next assistant. Never publish private data, downloaded packs or pairing codes.

## Verification in the original Linux workspace

Blender 4.3.2 generated a 53-bone rig. Both Catch layers together matched 16 targets per hand. All 15 Handcraft tests passed. Humanoit 1.2.0 responded to an MCP initialize and tool-list request with no editor attached. Across the main run and targeted retries 351 public tests passed and 9 were skipped. Three fitting tests needed a temporary directory outside a Git tree. The compiled web files passed a 740-reference check after rerunning the Companion packaging hook with a workspace-local HUMANOIT_HOME. The setup scripts include these path adjustments. This does not verify a live paired editor or in-game motion.
