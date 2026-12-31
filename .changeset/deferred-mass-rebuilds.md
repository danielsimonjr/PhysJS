---
'@danielsimonjr/physjs': minor
---

Add live deferred mass rebuild controls matching Box2D/Box3D: export `applyMassFromShapes(world, body)` and accept `{ updateMass?: boolean }` on `addCollider`, `addColliders`, `removeCollider`, `removeColliders`, and `setDensity` so procedural multi-shape edits can rebuild mass, inertia, and automatic mass frames once after all changes.
