# Game development toolkit for Codex

For character motion, read [3D Animation and Biomechanics](animation-biomechanics/SKILL.md). Run `python3 setup-animation.py install` and `python3 setup-animation.py check` here for the project-local `$animation-biomechanics` skill. Use `python3 animation-biomechanics/test_motion.py` to check the diagnostic tool. Follow [the shared handoff](CLAUDE.md#3d-animation-and-biomechanics) for game-specific trials.

For Unreal Engine 5 and Dons of London, follow the [UE5 module](animation-biomechanics/references/ue5.md) and [handoff](CLAUDE.md#unreal-engine-5-for-dons-of-london). Test the exporter with `python3 animation-biomechanics/test_ue5.py`. Check the actual engine and rig before game integration.

For visual work, read [NVIDIA setup](nano/README.md). Run `bash setup-nano.sh` from this directory to install the local skills. Use `$game-visuals` for game effects. Reserve `$nano-code2video` for standalone films and `$nano-coding` for an explicit small refactor. See [the interactive guide](nano/game-visuals/SKILL.md) for testing.

Read README.md and CLAUDE.md for the shared setup, usage, verification and game integration notes. Keep setup separate from playable builds. Do not download the optional Epic character data. Track scripts and documentation only.
