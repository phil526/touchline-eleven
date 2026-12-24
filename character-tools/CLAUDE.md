# Character toolkit handoff for Claude Code

Read README.md. Run commands from the directory containing this file. If vendor/ is absent, review and run `bash setup.sh`. Otherwise run `bash verify.sh`. These tools are independent of the game build. Keep optional Epic character data excluded, and leave AI editor access unpaired unless the user starts pairing.

For a football goalkeeper prototype, start with `bash blender.sh -b -P check_mpfb.py`. This checks a real MPFB game_engine skeleton against Handcraft's Catch_l, Catch_r and wrist layers. Name compatibility alone does not establish correct motion. Fit the rest axes and hand size, then inspect ball contact at catch and release. Keep the existing gameplay ball authoritative.

Touchline Eleven's existing close-up hands are procedural geometry. A new joint-driven hand needs its own skinning. Test one isolated keeper before proposing changes to match rendering. Compare size, load time and frame time against the current implementation. Preserve the distant player models. Do not ship the complete animation bank to the browser when a few clips suffice.

Keep derived work under output/ until approved for a game. Record tool revisions, asset rights, export settings, joint mapping and test results for the next assistant. Never publish private data, downloaded packs or pairing codes.

## Verification in the original Linux workspace

Blender 4.3.2 generated a 53-bone rig. Both Catch layers together matched 16 targets per hand. All 15 Handcraft tests passed. Humanoit 1.2.0 responded to an MCP initialize and tool-list request with no editor attached. Across the main run and targeted retries 351 public tests passed and 9 were skipped. Three fitting tests needed a temporary directory outside a Git tree. The compiled web files passed a 740-reference check after rerunning the Companion packaging hook with a workspace-local HUMANOIT_HOME. The setup scripts include these path adjustments. This does not verify a live paired editor or in-game motion.
