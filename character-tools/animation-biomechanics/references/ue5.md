# Unreal Engine 5 animation module

Use alongside the [seven biomechanics steps](../SKILL.md) for character movement and animation reviews. Start with one playable character and one repeatable action. Record the engine minor version from the editor, the .uproject, enabled plugins, skeleton, Animation Blueprint (AnimBP), movement owner, root-motion mode, montage slots, network roles, target platform and frame budget. Inspect the actual project before naming assets or enabling plugins. Keep experiments in a local test map or copies of assets. Use only assets the team can access.

## First trial for Dons of London

Use a short pavement route with a straight section, a 90° turn, a kerb and a stop. If the build supports aiming, repeat while aiming and strafing. Keep starting transforms, input timeline, camera and speed constant. Capture the current setup first. For a review, report the evidence and proposed change before altering assets.

| Moment | What to inspect | What to record |
| --- | --- | --- |
| Straight walk and sprint | Cadence, stride, lean, counter-rotation, gaze | Support pivot drift in cm, angular speed peaks, loop error on one steady cycle |
| Cut and stop | Leading foot, trailing heel, knee direction, braking | Contact frame, time to settle and any double step |
| Kerb | Heel and toe clearance, support transfer, pelvis height | Worst sole penetration and knee pop by side |
| Optional aimed strafe | Torso twist, shoulder lag, wrist contact | Grip separation and reticle stability under movement |
| Crowd repeat | Near and distant characters taking the same route | Visible count, LOD transitions, p95 game, animation and GPU times in ms |

Use the following tools only where the measured problem warrants them. Keeping an existing Blend Space or state machine is appropriate when its transitions and contacts already meet the target.

## 1. Motion Matching and Pose Search

Inspect the active locomotion graph and trajectory producer. Compare the existing walk, start, stop, pivot and strafe coverage with the actions in the test. For a Motion Matching trial, verify Pose Search availability, map the correct skeleton and build a small database of compatible clips. Use a schema with future trajectory and relevant pose features such as feet and pelvis. Give the query the same coordinate frame, facing and velocity convention as the database. Keep free running and aim-relative strafing distinguishable. Inspect the selected pose and jump costs during braking before tuning weights. Missing pivots require more coverage. Check search time and memory on the target hardware. [Epic's sample project](https://dev.epicgames.com/documentation/en-us/unreal-engine/game-animation-sample-project-in-unreal-engine) illustrates database selection and trajectory queries.

## 2. Control Rig and animation layers

Sketch the current graph and mark the owner of each joint. A starting order is locomotion, slot and aim layers, then contact corrections with a [Control Rig node](https://dev.epicgames.com/documentation/en-us/unreal-engine/control-rig-in-animation-blueprints-in-unreal-engine). Check any post-process AnimBP for later overrides. Transfer the input pose, map local axes and reset transient controls on state changes. Implement movement-specific shoulder, elbow and wrist delays in seconds, fading them during a grip or handoff. Apply rig-space limits after additive layers. Verify both sides with the rig weight at zero and one. Avoid feeding a solved hand transform back into its own target.

## 3. Full-Body IK and foot placement

Check for existing foot placement before adding [Full-Body IK](https://dev.epicgames.com/documentation/en-us/unreal-engine/control-rig-fullbody-ik-in-unreal-engine). Test a two-bone chain first when only one limb needs correction. For linked supports, use the pelvis as the solve root, set preferred knee directions and angular bounds, then tune stiffness and reach. Supply ground samples from a thread-safe game-side path. Convert world hits and normals to the rig's solve space once. Weight foot effectors with verified plant curves or events. Preserve the pivot in support space while planted. Switch heel to toe on roll and release on lift, intentional skid or teleport. Check stairs, slopes and moving supports. Keep the capsule authoritative.

## 4. Motion Warping

For an existing contextual action such as reaching a door, identify the desired final root transform using the interaction point and the authored offset. Verify the montage's root motion and the character's extraction mode. With [Motion Warping](https://dev.epicgames.com/documentation/en-us/unreal-engine/motion-warping-in-unreal-engine) available, bind a named warp target before its matching notify window. Warp the approach, then use hand IK for the final reach. Reject excessive distance or angle, handle an obstructed destination and remove stale targets on interruption. Verify cancellation, collision and server/client agreement. Keep hit timing and game rules under their original authority.

## 5. MetaHuman compatibility

If a licensed MetaHuman is already present, inspect its body skeleton, retarget pose, IK Rig chain mapping and root scale. Preview a duplicate body sequence across proportions before retargeting a set. Inspect wrists, twist bones and foot height. Preserve face animation, body-to-head alignment, correctives and post-process graphs. Check [LODSync](https://dev.epicgames.com/documentation/en-us/metahuman/lodsync-component-for-unreal-engine) near transitions for neck seams and mismatched face or body detail. Without a MetaHuman, run the body checks on the available rig and mark MetaHuman verification pending. No additional character data is required or included.

## 6. Crowd performance

Measure one character, a representative group and peak visible population on the same camera path. Log hardware, resolution, warm-up, character counts and frame-time distributions. Separate animation CPU work from rendering, skinning and hair costs in Unreal Insights. Reserve detailed IK and full-frequency evaluation for nearby or interacting characters. Try simpler far graphs, fewer traces and lower mesh LODs. Where supported, trial the [Animation Budget Allocator](https://dev.epicgames.com/documentation/en-us/unreal-engine/animation-budget-allocator-in-unreal-engine) on registered budgeted mesh components. Avoid stacking competing tick throttles. Repeat as the camera approaches and check for pops, frozen faces, lost notifies and altered gameplay. Measure with diagnostics off for the final comparison.

## 7. Automated checks and runtime verification

Use the exporter below for an isolated sequence. For gameplay, capture the final evaluated mesh after graph, rig and post-process work. In a development-only fixed-step test, log parent-local joint rotations (XYZW) and active sole pivots in world or support space (metres) to the [checker schema](../SKILL.md#running-the-checker). Sample after pose finalization, including the component transform exactly once. Reject duplicate or skipped simulation steps. Repeat at 30, 60 and 120 Hz where supported. Test loop continuity only on the same phase of a steady gait. For a cut, stop or interaction, measure events and transitions instead.

Use [Rewind Debugger](https://dev.epicgames.com/documentation/en-us/unreal-engine/animation-rewind-debugger-in-unreal-engine) with Animation Insights enabled where available. Record Play In Editor, select the actor and scrub around each reported frame. Compare the selected pose, montage state, curves and final contact. Identify whether an issue first appears in the asset, layering, rig, motion warp or level geometry. Disable recording for performance measurements.

## Export an AnimSequence

The [Python exporter](../scripts/export_ue5.py) targets the UE 5.6 Editor API. Confirm the local API before using other versions. It reads an existing, non-additive AnimSequence and creates a local JSON file. It cannot observe a live AnimBP, procedural IK, collision, network smoothing or runtime warping. A bake is useful only for motion actually captured in that asset.

1. In a development checkout with the Python Editor Script Plugin available, verify [AnimSequenceBase](https://dev.epicgames.com/documentation/en-us/unreal-engine/python-api/class/AnimSequenceBase?application_version=5.6), [AnimPose](https://dev.epicgames.com/documentation/en-us/unreal-engine/python-api/class/AnimPose?application_version=5.6) and [evaluation options](https://dev.epicgames.com/documentation/en-us/unreal-engine/python-api/class/AnimPoseEvaluationOptions?application_version=5.6). Restart the Editor if enabling the plugin. Keep the toolkit outside Content.
2. Save this example as `output/clip.json` in the toolkit. Replace the asset path and bone names with the exact names in the project. Calibrate all example tolerances against a reviewed clip. Exclude intentional root yaw from joint seam checks. Use `loop: true` only for a complete cycle with its real endpoint.

```json
{
  "asset": "/Game/Animation/Example_Walk.Example_Walk",
  "fps": 60,
  "loop": false,
  "joints": ["pelvis", "calf_l", "calf_r", "hand_l", "hand_r"],
  "limits": {"speed_deg_s": 900, "drift_m": 0.015, "seam_deg": 1, "seam_deg_s": 80},
  "fixed_support_space": false,
  "contacts": []
}
```

3. In the Unreal Output Log Python console, run these lines individually after changing the absolute path. Choose a fresh filename for each run.

```python
from pathlib import Path
import runpy
kit = Path("C:/tools/touchline-motion/character-tools")
exporter = runpy.run_path(str(kit / "animation-biomechanics/scripts/export_ue5.py"))
exporter["export"](kit / "output/clip.json", kit / "output/trace.json")
```

4. In a terminal at the toolkit root, run `python3 animation-biomechanics/scripts/check_motion.py output/trace.json`. On Windows use `py -3` if needed. The exporter rounds the interval count and records the actual uniform sample rate to preserve the endpoint. Compare first, middle and last samples with the Editor. Exit 1 indicates a threshold violation and 2 indicates invalid checker input. A SKIP for drift is expected with no contacts. Require a measured drift result in any test intended to cover foot placement.

### Measuring planted feet

The pose's WORLD transform is evaluated in the sequence frame. Confirm the asset includes the correct root travel against a fixed surface by comparing root displacement with the reference. For an in-place walk driven by character movement, root-locked sequence or moving platform, leave contacts empty and use a gameplay trace for drift. An isolated asset cannot reconstruct missing travel.

When the reference frame is verified, set `fixed_support_space` to true and replace `contacts` with measured windows like this array. The example uses a made-up pivot. Set the heel or toe offset in that bone's local centimetres using the mesh. Use separate inclusive windows for each support, each with at least two samples. Avoid splitting a plant across a loop boundary.

```json
[
  {"bone": "foot_l", "offset_cm": [0, 0, -5], "start_s": 0.1, "end_s": 0.3}
]
```

### Return to the next assistant

Record the engine version, test route, rig and animation owner, reference source, capture type, sample rate, support frame, worst measurement with joint and time, skipped checks, frame budget and smallest justified change. Keep traces, local asset paths and private project files out of public commits.
