---
'@danielsimonjr/physjs': minor
---

Accelerate live scene queries (`raycast`, `raycastAll`, `visitRayHits`, `shapeCast`, `shapeCastAll`, `visitShapeHits`, `overlap`, `visitOverlaps`, `pointQuery`, `visitPointHits`, `queryAabb`, `visitAabb`, `projectPoint`, `projectPointAndGetFeature`, `collideMover`, and `moveCharacter`) with a lazy, incrementally synchronized `DynamicTree` BVH, and add `visitRay`, `queryRay`, and `visitNearest` methods to `DynamicTree`.
