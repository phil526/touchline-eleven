---
name: game-visuals
description: Build or review interactive Three.js and WebGL game effects, cameras and procedural scenes. Use for gameplay visuals and real-time replay work.
---

# Real-time game visuals

Start with one visible effect in an isolated scene. Find the game's renderer, simulation clock, input path, quality settings and cleanup hooks before editing. Record a baseline at fixed resolution, seed and camera. Follow the game's own build, licensing and test conventions.

## Adapt the film techniques

1. Describe the intended effect at a specific gameplay event. Choose a readable silhouette, camera distance, palette and timing. Define reusable geometry, material and easing functions. Put camera keyframes and effect parameters in data when that avoids repeated logic.
2. Drive the effect from simulation time and a separate, seeded visual random stream. Keep physics, hit detection, authoritative ball state and network messages unchanged. A visual should pause, resume, replay and reset correctly. Keep the existing input and camera controls available.
3. Share geometry and materials. Pool short-lived particles, cap their count, and use instancing when profiling justifies it. Avoid per-frame allocation and blocking readbacks in the live renderer. Dispose owned resources on scene exit. Leave shared resources to their owner.
4. Budget for the target device. Preserve readable low-cost materials and reduced-motion options. Keep animated effects clear of HUD elements and telegraphs. Check camera near planes, occlusion, shader errors, resize and context restoration.
5. Compare the same moments before and after. Capture idle, onset, peak and decay. Check frame time, draw calls, triangles, memory after repeat spawns, build size and loading time. Identify the hardware and resolution. A headless software render verifies function only. Report unmeasured values explicitly.

## First experiments

* Night Sortie — test one thruster plume tied to boost intensity. Compare the brightest frame against the aiming reticle. Spawn and retire the effect repeatedly to check for leaked GPU resources.
* Touchline Eleven — replay a recorded attack with one moving camera. Interpolate snapshots while retaining the existing ball and player transforms. Verify that skipping the replay leaves the match state unchanged.

For a standalone film, explicitly invoke nano-code2video in a separate working directory. Keep its capture driver, fixed frame count and offline export outside game bundles. Use nano-coding for a bounded refactor only when requested. Preserve tests, comments that explain constraints, public interfaces, configuration and dependency locks. Check rights before adapting any external work.
