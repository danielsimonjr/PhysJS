---
'@danielsimonjr/physjs': minor
---

Add live `setJointFrames` for in-place joint anchor, axis and reference retargeting (including Box2D 3.2.0 `motor` joint dragging and `massFrame: 'automatic'` bodies) and `getJointSeparation` for instantaneous linear and angular constraint gauges.

When a world-space axis or axle edit has no explicit reference and the current pose does not match the stored reference, the joint zero is re-based to the current relative pose, which shifts the zero for limits and motor targets after the edit.
