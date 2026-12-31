---
'@danielsimonjr/physjs': minor
---

Add live body-level sensor and overlap queries matching Box2D/Box3D: export `getBodySensorOverlaps(world, body)` for inspecting all active sensor overlap pairs involving a body, and export `overlapBody(world, body, options?)` (plus `QueryIndex.overlapBody`) for testing a compound body's enabled colliders at its current or a hypothetical transform without mutating or waking the body.
