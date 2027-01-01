---
'@danielsimonjr/physjs': patch
---

Return `rawInertiaTensor` in body coordinates when `setMassProperties` receives singular principal moments on a body with a turned mass frame. Omit it when a moment about a turned axis is infinite. Clear it when Box replay applies a recorded mass command. Document that stored axis locks also stop a `kinematic-velocity` body.
