---
'@danielsimonjr/physjs': minor
---

Add `stopAtPenetration` option to scene `shapeCast`, `shapeCastAll`, `visitShapeHits`, and `QueryIndex` casts (ignoring separating or stationary initial overlaps when `false` while still stopping on deepening penetration), extend rotating/curved sweep separation tracking so `shapeCast({ slide: true })` and `timeOfImpact({ stopAtPenetration: false })` also keep ignoring an initially separating overlap until it clears or turns back to closing, and export unrounded `convexPolygon` and `convexHull` shape constructors that compute and centre convex hulls from arbitrary 2D or 3D point clouds.
