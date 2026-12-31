---
'@danielsimonjr/physjs': minor
'@danielsimonjr/physjs-core': patch
---

Support `fixInternalEdges` ghost-normal filtering and `oneSided` front-face filtering on 3D `triangle`, `triangleMesh`, and `heightfield` colliders across discrete steps, continuous sweeps, character movement, rays, and parallel workers. Live 3D heightfields from `addHeightfield` also accept `fixInternalEdges`, and seams follow later height, hole and collision filter edits. Sensor pairs ignore internal edges, and a `oneSided` triangle reports only sensors on its front side.
