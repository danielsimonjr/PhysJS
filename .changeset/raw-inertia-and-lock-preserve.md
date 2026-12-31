---
'@danielsimonjr/physjs-core': minor
'@danielsimonjr/physjs': minor
---

Preserve raw symmetrized 3x3 inertia tensors for readback via `getBodyMassProperties(world, body).rawInertiaTensor` (even when `singular: 'zero'` collapses solver inverse inertia) and add opt-in `preserveLocks` on `setBodyType` and `allowPrescribed` on `setAxisLocks`.
