---
'@danielsimonjr/physjs': minor
---

Extend `MultibodyLoop` closures beyond `point` and `distance` to support `angular`, `fixed`, `revolute`, `prismatic`, and `cylindrical` loop constraints with exact rotating-frame Coriolis and precession acceleration bias, `angularError`/`angularSpeed`/`angularImpulse`/`torque` on `MultibodyLoopState`, rotation-error tracking in `inverseKinematics`, and scene checkpoint round-trip support. Checkpoints saved before this change still load, with zero angular loop reactions.
