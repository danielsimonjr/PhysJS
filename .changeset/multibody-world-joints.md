---
'@danielsimonjr/physjs': minor
---

Allow ordinary `world.joints` (`fixed`, `hinge`, `spherical`, `distance`, and `rope` via `addJoint`) to connect mapped multibody links to dynamic, static, kinematic, or other multibody bodies in `stepMultibodyScene` / `stepMultibodyScenes`, solved in the tangent-space multibody constraint solver with reaction readback, breakage, wake propagation, `coupleRigidBodies` stack coupling, compression-mode rebound, and checkpoint support.
