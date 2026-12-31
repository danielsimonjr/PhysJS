---
'@danielsimonjr/physjs': minor
---

Add opt-in `persistMovingPatches` (co-rotating support normals beyond 10 degrees, per-cluster recycling fallback, and cache-backed triangle persistence across transient narrowphase drops) and `splitResponse` (`'merged' | 'cluster' | 'material'`) to `box3DContactHooks`, plus unique per-cluster `retainedContactPatch` ownership and `graphKey` suffixes.
