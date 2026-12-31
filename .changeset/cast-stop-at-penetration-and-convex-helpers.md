---
'@danielsimonjr/physjs': minor
---

Add `stopAtPenetration` option to scene `shapeCast`, `shapeCastAll`, `visitShapeHits`, and `QueryIndex` casts (ignoring separating or stationary initial overlaps when `false` while still stopping on deepening penetration), and export unrounded `convexPolygon` and `convexHull` shape constructors that compute and centre convex hulls from arbitrary 2D or 3D point clouds.
