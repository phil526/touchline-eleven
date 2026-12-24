# NVIDIA skills and interactive game visuals

Run commands from the toolkit directory that contains `setup-nano.sh`. The installation stays in this project. Open that directory as the working project for Codex or Claude Code. Start a fresh session there if the skills list is already cached.

## Install

Use Bash, Git, Python 3.10+, Node.js 22.12+ and npm. Allow downloads from GitHub and the npm registry. The installer uses the pinned versions in install.py and package-lock.json. A second run replaces only the local npm dependency directory and checks existing skills before reuse.

```bash
bash setup-nano.sh
python3 nano/install.py check
node nano/check.cjs
```

To test a real WebGL2 drawing context with Chromium installed, run `node nano/check.cjs --render`. Set CHROMIUM to the executable path if needed. This test uses software rendering, compares pixels at two rotations and repeats the first frame. It checks Three.js geometry cleanup. Profile frame times separately on target devices.

Rendering a film may require Chromium, FFmpeg, FFprobe, Blender or other tools for that particular example. The installer reports which tools it finds. To use the supplied capture driver from a trusted local working directory with its own scene.js, copy assets/capture.cjs next to the scene and set `export NODE_PATH="$PWD/nano/node_modules"` from this toolkit before changing directories. Review the driver's browser flags before use. It disables browser sandboxing, so keep it isolated from untrusted files and external content. The WebGL check uses its own local test scene.

## Pick a skill

| Purpose | Claude Code | Codex |
| --- | --- | --- |
| Interactive game scenes, effects and replays | `/game-visuals` | `$game-visuals` |
| Standalone cinematic footage | `/nano-code2video` | `$nano-code2video` |
| A specific small refactor with existing tests | `/nano-coding` | `$nano-coding` |

The installer builds project-local copies under .claude/skills and .agents/skills. NVIDIA's skill bodies, reference files and capture script stay intact. The installer changes the discovery metadata and supplies a Codex policy file to make both NVIDIA skills opt-in. [Game Visuals](game-visuals/SKILL.md) is a separate guide for interactive rendering. Keep film-specific code size and file layout guidance confined to standalone exports. Preserve game controls, licenses, dependency locks, multiplayer state and tests.

## Browse the reference library

[The source index](https://github.com/nanolize/code2video-nano/tree/701287507fbae9b01802431abd4f904e9cea17bf) is available locally at vendor/code2video-nano/index.html. The installer checks sources.csv for all 23 pairs across 21 projects and resolves the brief, entry script and scene for every version. It does not execute these examples.

| Study | Where to look under vendor/code2video-nano | What to compare |
| --- | --- | --- |
| Mech Arena | mech-arena/ | Thruster visibility, combat staging and camera motion |
| Cyber Harbor Bridge | cyber-harbor-bridge/variant-b/ | Rain, emissive lighting and distant geometry |
| Quantum Bloom | quantum-bloom/ | Particle patterns, colour and overdraw |

Study both versions. Check the rights to each example before copying or distributing code or assets. The [NVIDIA source](https://github.com/NVlabs/nanolize/tree/1eabee609a29f047d9212e2050ff4a72708984c3) retains its own license and notices. The examples come from a separate repository. The general Nanolize rewrite engine and film production harness remain inactive. Only the two skill directories are installed from the NVIDIA checkout.
