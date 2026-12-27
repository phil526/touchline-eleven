# Game character and 3D visual tools

Choose any combination of the following tools. No game runtime depends on the toolkit.

* **[Unreal Engine 5 for Dons of London](animation-biomechanics/references/ue5.md)** — Included with the shared skill below. See the [Claude setup and first trial](CLAUDE.md#unreal-engine-5-for-dons-of-london) for the sequence exporter and tests.
* **[3D Animation and Biomechanics](animation-biomechanics/SKILL.md)** — Run `python3 setup-animation.py install` and `python3 setup-animation.py check` for the shared Codex and Claude Code skill. Run `python3 animation-biomechanics/test_motion.py` to verify the checker. See the [Claude handoff](CLAUDE.md#3d-animation-and-biomechanics).
* **NVIDIA and game visuals skills** — Run `bash setup-nano.sh` for Nano-Code2Video, optional Nano-Coding, Game Visuals and the example library. See the [setup and checks](nano/README.md) and [Claude handoff](CLAUDE.md).
* **Character tools** — Run `bash setup.sh` for MPFB2, Handcraft and the Humanoit source with its local bridge. The private Epic character pack stays excluded.

## Install and check the character tools

Use Bash on Linux with Git, Node.js 24, npm, Python 3 and Blender 4.3.2. Set BLENDER to an absolute path if the executable is outside PATH. Extract into a writable folder, then run:

```bash
bash setup.sh
```

Setup fetches exact revisions from GitHub and uses npm lockfiles with install scripts disabled. It requires network access to GitHub and npm. It reinstalls the two local node_modules directories when repeated. Run `bash verify.sh` to check existing installs without reinstalling. Allow subprocesses and loopback for the tests. The public tests and editor build can take several minutes. Verify the exit code before using the install.

## Use

* **[MPFB2](https://github.com/makehumancommunity/mpfb2)** — Run `bash blender.sh` to launch Blender with a local profile and the extension enabled. Run `bash blender.sh -b -P check_mpfb.py` to create a temporary human, attach the game_engine rig and check left and right Catch animation targets. The test saves no character. See vendor/mpfb2/script_samples for customization. MPFB code is GPLv3. Bundled assets are CC0. Review additional packs separately.
* **[Handcraft](https://github.com/kevintngo/handcraft)** — Use vendor/handcraft/library/catalog.json for timing, vendor/handcraft/library/hands.glb for tracks and vendor/handcraft/retarget for fitting. Prefer these files with Blender 4.3. The upstream Blender scenes target a newer Blender. Include the upstream LICENSE and NOTICE when distributing applicable files.
* **[Humanoit](https://github.com/azakhary/humanoit)** — `node check_mcp.mjs` initializes the server, confirms the pairing tool and disconnects. The web build is under vendor/humanoit/output/web. The local editor preview needs a separate private character pack. That pack is intentionally excluded. A successful build does not enable the local preview. Do not run setup:local or accept publisher terms on the user's behalf. The editor's MIT license does not cover every asset.

Keep downloaded libraries, personal reference files, editor projects and generated drafts outside tracked game paths. Use output/ here for drafts. Review export rights and record the source revision and notices with each asset before shipping.

## Local assistant connection

An MCP-capable client and the editor have to be on the same computer for pairing. For an available editor session follow [the upstream pairing guide](https://github.com/azakhary/humanoit/blob/31ebd492d41543327421d4ff33850549b15a675b/docs/browser-and-mcp.md). Use the exact editor origin and the local absolute path to vendor/humanoit/mcp/server.mjs. Keep the one-time code private. Grant only required editor permissions and switch assistants through the editor. No client settings, credentials or pairing codes are included.
