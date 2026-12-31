---
'@danielsimonjr/physjs': minor
---

Add `carryStanding` option to `CharacterOptions` so standing or horizontally moving characters ride supporting kinematic platforms automatically when `platformDt > 0`, while preserving default Rapier 0.21 blocking-hit-only behavior.
