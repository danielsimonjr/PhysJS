---
'@danielsimonjr/physjs-core': minor
'@danielsimonjr/physjs': minor
---

Add `setJointEnabled` / `isJointEnabled` (and `enabled` in `JointDescriptor`) to toggle joints without losing handles, add implicit backward-Euler `springModel: 'force' | 'acceleration'` support to `spring` joints, and allow `setJointSpring` to retune `type: 'spring'` joints at runtime.
