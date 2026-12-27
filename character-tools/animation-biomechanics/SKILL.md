---
name: animation-biomechanics
description: Plan, implement or review Unreal Engine 5 (UE5) and other 3D character movement, procedural locomotion, IK, retargeting and animation quality tests. Use for walking, sprinting, cuts, kicks, jumps, catches, landings, hand contact and gait loops.
---

# 3D Animation and Biomechanics

Start with one action on one rig. Identify the authoritative movement, clock, contact events, rig axes and scale, ground plane, animation layers and target camera. For a review, report findings against these seven steps. For implementation, capture a baseline and run the checks below before expanding the change. Keep simulation, collision, input, network state and the ball under their existing owners.

For Unreal Engine 5 or Dons of London, also read the [UE5 module](references/ue5.md). Identify the project and engine version first. Use the [Editor exporter](scripts/export_ue5.py) for sequence checks. Validate final gameplay poses separately.

## 1. Research the movement before keyframing

Consult relevant biomechanics literature, coaching material or licensed reference footage for the specific action, speed, surface and body type. Record the source, viewing angle, frame rate if known and what you observed. Mark contact, weight acceptance, push-off, flight, recovery and any prop contact on a timeline. Compare side and front views where possible. Separate measured timings from estimates. If references are unavailable, label the motion provisional and list what to verify. For a mech or stylised creature, establish its supports, mass distribution, actuation limits and intended exaggerations.

## 2. Define a gait for each movement

Write a row per walk, jog, sprint, side-step and relevant transition. Include speed (m/s), cadence (steps/min), stride (m per same-foot cycle), stance fraction per foot, torso lean (degrees, specify axis), foot clearance, arm swing and blend duration. For a symmetric biped, speed = stride × cadence / 120. A 3 m stride at 180 steps/min implies 4.5 m/s. This is an arithmetic example. Fit actual values to the reference and rig.

For ground travel, advance cycle phase by measured distance divided by stride, wrapping at one. Preserve the support foot across speed blends. Stop accumulating at rest, reset on teleports and handle in-place turns separately. For kicks and jumps, define preparation, contact, follow-through and recovery times relative to the gameplay event.

## 3. Bound joints in rig space

Map left and right rest axes, bind pose, bone lengths and any mirrored axes. Record joint, local axis, neutral, minimum, maximum, units and source. Specify elbow and knee flexion, shoulder and hip swing and twist, forearm rotation, wrist flexion and radial/ulnar deviation. Use the rig and reference to set ranges. Ease into limits, then enforce hard bounds after layering. Use continuous quaternions and stable bend directions. If a target is unreachable, adjust the body or relax the constraint before stretching a limb. Test both sides and extreme poses.

## 4. Plant with IK and recover from the hip

During support, anchor the active heel, sole or toe on the surface using inverse kinematics (IK). Use surface-local coordinates for moving platforms. Transfer the pivot during foot roll. Check reach, knee pole and sole clearance. Blend out at toe-off. Lead recovery with the hip using forward kinematics (FK), fold the knee, drive it forward and extend for landing. Blend back into contact without a position or speed jump. An existing procedural solver can reproduce that arc with targets. Keep it if tests pass. Release anchors for intentional slides and airborne actions.

## 5. Balance pelvis, torso and head

Transfer weight towards the support leg. Derive pelvic rise, drop and yaw from the step. Counter-rotate the chest, add bounded acceleration and turn lean, then damp excess head motion while retaining deliberate gaze. Watch a front view for side sway and a side view for impact absorption. Preserve purposeful trunk rotation in a kick, throw or dive.

## 6. Offset shoulder, elbow and wrist timing

Drive a relaxed swing from the shoulder, allow the elbow to follow, then let the wrist settle. Measure offsets in seconds or fractions of a cycle and tune them by speed. Avoid frame-count delays. Fade the lag as a hand reaches a fixed target, lock the contact for the required interval and blend back to follow-through on release. For a keeper, measure both gloves against the authoritative ball. Verify available joints before promising finger articulation.

## 7. Automate checks and review the result

Use the game's test harness or the bundled [motion checker](scripts/check_motion.py). Capture final post-solve transforms at 30, 60 and 120 Hz with the same action, starting state and event times. Calibrate tolerances per action from a reviewed baseline and character scale. Record failures with time, joint, observed value and limit.

* Measure drift from touchdown across the entire planted interval. Track the actual contact point. Separate pivots, deliberate skids and airborne phases.
* Measure shortest-arc angular speed of local joint rotations between samples. Check anatomical bounds separately against the rig map. Inspect speed spikes around IK switches and blends.
* For a steady loop, compare the same phase one cycle apart, removing intended root travel and yaw. Check pose and incoming versus outgoing velocity. For one-shot actions check transitions and contact timing instead of forcing a loop.

Inspect at normal speed and slow motion from the gameplay camera and a close side view. Compare before and after under matched conditions. Repeat at game scale, measuring frame time and allocations. Report reference, parameters, limits, tests run, worst errors, untested cases and remaining visible issues. Keep diagnostic sampling out of release builds.

## Touchline Eleven starting point

Read the game checkout's [animation code](https://github.com/phil526/touchline-eleven/blob/main/client/animation.js) and [existing tests](https://github.com/phil526/touchline-eleven/blob/main/tests/animation.test.js). Preserve distance-based gait, foot anchors, counter-rotation, head damping and existing checks. Start with a sprint, sharp cut and shot. Measure supporting boot drift and strike timing, then compare arm follow-through. Use a separate steady sprint for the loop check. Check a goalkeeper catch at first contact, hold and release. Profile all 22 players after the single-rig trial.

## Running the checker

From the toolkit, run `python3 animation-biomechanics/scripts/check_motion.py output/sprint.json`. In another project resolve the script relative to this SKILL.md. Python 3.10+ suffices. Supply a JSON object like the following. The four samples illustrate the format with a stationary pose. The tolerances are illustrative.

```json
{
  "fps": 60,
  "loop": true,
  "limits": {"drift_m": 0.015, "speed_deg_s": 900, "seam_deg": 1, "seam_deg_s": 80},
  "frames": [
    {"contacts": {"left": [0, 0, 0]}, "joints": {"knee": [0, 0, 0, 1]}},
    {"contacts": {"left": [0, 0, 0]}, "joints": {"knee": [0, 0, 0, 1]}},
    {"contacts": {"left": [0, 0, 0]}, "joints": {"knee": [0, 0, 0, 1]}},
    {"contacts": {"left": [0, 0, 0]}, "joints": {"knee": [0, 0, 0, 1]}}
  ]
}
```

Export uniformly spaced frames. Use metres for contact XYZ in world or support space. Omit inactive contacts and change keys when the pivot changes. Keep joint names constant with parent-local unit quaternions in XYZW order. For a loop include the true sample at the end of one cycle, before a playback reset. Choose a seam outside the measured foot's stance or capture a separate multi-cycle trace for drift. Use `loop: false` for transitions. The checker covers rotation seams. Also test root-relative translations, event alignment, penetration and joint limits in the game. A skipped measurement provides no evidence of quality.

The seven prompts in [the original discussion](https://x.com/maxt3chno/status/2137178032917930148) informed this workflow. Validate the results on the target rig.
