---
'@danielsimonjr/physjs-core': minor
'@danielsimonjr/physjs': minor
---

Add live per-joint force/torque threshold events (`jointThreshold` in `EVENT_TYPES`, `drainEvents`, and `stepWithReports`) and stored soft constraint tuning (`constraintHertz`, `constraintDampingRatio`) with `setJointEventThresholds`, `setJointForceThreshold`, `setJointTorqueThreshold`, and `setJointConstraintTuning` across ordinary, WASM, parallel, island-substep and ordered Box2D/Box3D steps.
