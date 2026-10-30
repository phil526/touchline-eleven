# Touchline Eleven change log

This log records implemented changes. Detailed checks and their limits are in [VERIFICATION.md](VERIFICATION.md); current controls are in [CONTROLS.md](CONTROLS.md). See the [image register](IMAGE-REGISTER.md) for screenshots, original material textures and the preserved earlier artwork. Source control retains the exact code for each revision.

## 30 October 2026 — Character presentation

- Replaced separate upper-arm, elbow and forearm pieces with one continuously bending surface. Elbow poses also drive the matching shadow deformation, including goalkeeper reaches.
- Reshaped the chest, shoulders, sleeves and shorts; added subtle differences in torso width across the squad. The kit markings follow the new surfaces.
- Sculpted the nose, brow, eye sockets, cheekbones, lips and chin into the head. Refined the scalp fit, small eye surfaces and generated facial shading.
- Added individual fingers and thumbs for close views, with correctly mirrored left/right geometry. Goalkeepers retain larger gloves. Distant hands use a simpler silhouette.
- Narrowed the boots and added side panels; retained laces, sock trim, team colours and shirt numbers.
- Added fabric weave bump detail, seams and restrained cloth shading using locally generated textures. Editable generators and archived PNG previews are included.
- Added opposing shoulder/hip movement, relaxed forearm rotation and subtle idle breathing. Penalty takers have a balanced split stance while waiting for input.
- Penalty and third-person views show the ball at its physical 0.11-metre radius so it fits the player and gloves. Sideline cameras retain the enlarged ball for readability. Physics is unchanged.
- Retained instanced rendering, distance detail and all 22 players. These are original sculpted procedural meshes, not imported commercial models, motion capture or photorealistic faces.
- Added a dated visual record, texture exports, image inventory and updated art/limitations documentation. Previous images are preserved.

## 30 October 2026 — Attacking runs

- Wide possession in the attacking third triggers separate near-post, far-post and cutback movement on both wings and at both ends.
- Runners target an onside position before release and continue during the delivery. The receiver follows the actual ball; explicit one-twos take priority.
- The holding midfielder and another supporting teammate stay behind the attack. Defensive mentality places the cutback option deeper.
- Runs end on turnovers, stoppages, shots or expiry. The human still chooses and takes every pass.

## 30 October 2026 — GitHub reconciliation

- Preserved the existing GitHub Codespaces configuration, automatic forwarded-server address and README instructions from the newer repository commits.
- Combined the named referee categories (Trip from behind, Late standing tackle, Slide from behind and Late slide) with the persistent explanation panel and distinct incident markers. Both existing and new player-ID metadata fields are retained.
- Retained contact-depth diagnostics and close-challenge feedback while using the tested tighter footprints, bounded six-centimetre allowance and clean-route AI commitment. No extra reach is granted beyond the actual foot sweep.
- Carried forward the repository's regression cases. Their side-contact fixture now reaches the tighter footprint, and their jockey fixture allows time to go around the shielding player. Assertions still require clean ball contact, a genuine late foul and defensive progress without a trip.
- Codespaces configuration was preserved, not launched or certified in this update.

## 20 October implementation, published 30 October 2026 — Fouls

- Reduced marginal standing/sliding trip contact and allowed a small spatial tolerance for near-simultaneous ball contact. Clear opponent-first trips remain fouls or penalties.
- AI checks the ball is exposed, jockeys around a shielding player and uses a short committed challenge. A late change can still cause a genuine foul.
- Restart panels identify whose ball it is and name the offender, victim and reason, separately from aiming instructions.
- Brief red triangle, cyan circle and gold diamond markers identify the offender, victim and incident. The explanation persists until the restart; offside explanations also remain visible.
- Recorded deterministic before/after AI matches, rule tests, actual browser foul fixtures and compact phone layouts. Advantage remains unimplemented.

## 20 October 2026 — Skills, keeper control and shot feedback

- Ball roll, body feint and fake shot, including charge cancellation and touch/controller controls.
- Manual penalty goalkeeper direction and timed dive, an assisted-save option and a repeatable keeper practice drill.
- Shot maps with selected-attempt details and actual goal/save/miss/block/woodwork outcomes.

## 19 October 2026 — Earlier delivered updates

The detailed sections and evidence in [VERIFICATION.md](VERIFICATION.md) retain these earlier changes:

| Area | Changes |
|---|---|
| Cameras and menus | Adjustable Broadcast, Telebroadcast and Third person; quit flow; stylish typography; original stadium title artwork; shared blue/silver/red menu palette; rounded buttons; top-right minimap. |
| Shooting and passing | Hold/release power, aiming guides, finesse/chip shots, charged short/through passes, first-time finishes, close-range assistance and one-twos. |
| Movement and possession | Sharper acceleration/braking, closer dribbling, cushioned first touches, 80%-speed Close Control with shielding, and a 1.5-second 30% burst for midfielders/forwards gaining possession. |
| Defending and rules | Standing/sliding tackles, initial contact-based foul decisions, manual human restarts, correct AI overhead throw-ins and directed penalties. |
| Aerial play | Timed headers, volleys and defensive clearances with matching poses. |
| Penalties and practice | Behind-taker aiming camera, manual penalty release, shooting/tackle drills and repeatable penalty practice. |
| Characters and keepers | Original anatomical models, lighter distant models, forward running, whole-body keeper dives, catches held between the gloves and punched rebounds. |
| Replays | Short automatic goal replays with skip and camera restoration. |
| Phones | Touch input, landscape layouts, movable/resizable controls and adaptive graphics/render resolution. |
| Sound | Match effects and referee cues, spatial/volume mixing, self-hosted licensed stadium ambience and saved audio controls. |
| Delivery | Hosted playable build and private GitHub source repository. |

## Maintaining this record

For each subsequent change, add its date, player-visible behaviour, relevant source and verification evidence. Keep new screenshots in a dated evidence folder; do not overwrite earlier comparisons. Archive newly created texture/image assets with their editable source and provenance in the image register. Record verification limits rather than treating emulated phone checks as physical-device benchmarks.
