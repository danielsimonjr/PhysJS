<!-- repo-map:no-verification -->
<!-- GENERATED FILE -- do not edit by hand.
     Regenerate with `repo-tools map`. -->

# Complete File Inventory

This report lists each source file that the map census finds, with a disposition. The census reads the files that git tracks. Outside a git work tree, it walks the folder. The census skips tool state, dependency folders and build output (for example `.git/`, `node_modules/`, `dist/` and `target/`), and `obj/` and `bin/` for C#.

**Language**: typescript

**Total files**: 516

## Disposition counts

| Disposition | Count | Meaning |
| --- | --: | --- |
| `reachable` | 247 | A `src`-area file that an entry root reaches. |
| `build-entry` | 2 | A `src`-area file that is an entry root, or an ambient `.d.ts` file that the compiler reads. |
| `test-only` | 0 | A `src`-area file that only a test reaches. |
| `orphan` | 5 | A `src`-area file that nothing reaches. Delete it, or wire it to a root. |
| `test` | 211 | A file in a `test/` or `tests/` folder, or a `*.test.ts` or `*.spec.ts` file. |
| `tool` | 3 | A file in a `tools/` or `scripts/` folder outside `src/`. |
| `config` | 5 | A `*.config.*` file of TypeScript or JavaScript. |
| `example` | 43 | A file in `examples/` or `docs/`. |
| `bench` | 0 | A file in `bench/` or `benchmarks/`, or a `*.bench.*` file. |
| **Total** | **516** | |

## Per-area counts

| Area | Files |
| --- | --: |
| `config` | 5 |
| `examples` | 43 |
| `src` | 254 |
| `tests` | 211 |
| `tools` | 3 |

## Per-package counts

| Package | Files |
| --- | --: |
| `(root)` | 56 |
| `@danielsimonjr/physjs` | 433 |
| `@danielsimonjr/physjs-core` | 27 |

## All files

| File | Package | Area | Disposition | Lines |
| --- | --- | --- | --- | --: |
| `assembly/bench.mjs` | (root) | src | orphan | 44 |
| `assembly/build.mjs` | (root) | src | orphan | 27 |
| `assembly/integrate.ts` | (root) | src | orphan | 52 |
| `core/bun-test-preload.ts` | @danielsimonjr/physjs-core | src | orphan | 9 |
| `core/src/catalog/body-fields.ts` | @danielsimonjr/physjs-core | src | reachable | 199 |
| `core/src/catalog/body-types.ts` | @danielsimonjr/physjs-core | src | reachable | 35 |
| `core/src/catalog/collision-cores.ts` | @danielsimonjr/physjs-core | src | reachable | 31 |
| `core/src/catalog/events.ts` | @danielsimonjr/physjs-core | src | reachable | 44 |
| `core/src/catalog/freeze.ts` | @danielsimonjr/physjs-core | src | reachable | 10 |
| `core/src/catalog/integrators.ts` | @danielsimonjr/physjs-core | src | reachable | 31 |
| `core/src/catalog/interaction.ts` | @danielsimonjr/physjs-core | src | reachable | 38 |
| `core/src/catalog/joints.ts` | @danielsimonjr/physjs-core | src | reachable | 327 |
| `core/src/catalog/materials.ts` | @danielsimonjr/physjs-core | src | reachable | 44 |
| `core/src/catalog/shapes.ts` | @danielsimonjr/physjs-core | src | reachable | 181 |
| `core/src/catalog/value-rules.ts` | @danielsimonjr/physjs-core | src | reachable | 39 |
| `core/src/config.ts` | @danielsimonjr/physjs-core | src | reachable | 94 |
| `core/src/index.ts` | @danielsimonjr/physjs-core | src | build-entry | 129 |
| `core/src/types/body.ts` | @danielsimonjr/physjs-core | src | reachable | 44 |
| `core/src/types/collider.ts` | @danielsimonjr/physjs-core | src | reachable | 215 |
| `core/src/types/collision.ts` | @danielsimonjr/physjs-core | src | reachable | 59 |
| `core/src/types/events.ts` | @danielsimonjr/physjs-core | src | reachable | 54 |
| `core/src/types/joint.ts` | @danielsimonjr/physjs-core | src | reachable | 297 |
| `core/src/types/numeric.ts` | @danielsimonjr/physjs-core | src | reachable | 10 |
| `core/src/types/shape.ts` | @danielsimonjr/physjs-core | src | reachable | 180 |
| `core/src/types/solver.ts` | @danielsimonjr/physjs-core | src | reachable | 110 |
| `core/src/types/world.ts` | @danielsimonjr/physjs-core | src | reachable | 83 |
| `core/tests/catalog.test.ts` | @danielsimonjr/physjs-core | tests | test | 268 |
| `core/tests/index.test.ts` | @danielsimonjr/physjs-core | tests | test | 10 |
| `core/tsdown.config.ts` | @danielsimonjr/physjs-core | config | config | 18 |
| `core/vitest.config.ts` | @danielsimonjr/physjs-core | config | config | 12 |
| `examples/adaptive-spatial.ts` | (root) | examples | example | 37 |
| `examples/benchmark-broadphase.mjs` | (root) | examples | example | 55 |
| `examples/benchmark-islands.mjs` | (root) | examples | example | 63 |
| `examples/benchmark-simplex.mjs` | (root) | examples | example | 57 |
| `examples/chain.ts` | (root) | examples | example | 71 |
| `examples/cluster-replay.mjs` | (root) | examples | example | 49 |
| `examples/cluster-stage.mjs` | (root) | examples | example | 42 |
| `examples/cluster-suspension.mjs` | (root) | examples | example | 40 |
| `examples/cluster-turns.mjs` | (root) | examples | example | 38 |
| `examples/corotational.ts` | (root) | examples | example | 30 |
| `examples/curved-shell.ts` | (root) | examples | example | 23 |
| `examples/decomposition.ts` | (root) | examples | example | 71 |
| `examples/dilation.ts` | (root) | examples | example | 39 |
| `examples/drucker-prager.ts` | (root) | examples | example | 35 |
| `examples/finite-plastic.ts` | (root) | examples | example | 27 |
| `examples/fmi3.mjs` | (root) | examples | example | 109 |
| `examples/geomagnetic.mjs` | (root) | examples | example | 38 |
| `examples/hydraulic-idler.mjs` | (root) | examples | example | 60 |
| `examples/instruments.mjs` | (root) | examples | example | 61 |
| `examples/parallel.mjs` | (root) | examples | example | 38 |
| `examples/peel.ts` | (root) | examples | example | 19 |
| `examples/quadratic-tetra.ts` | (root) | examples | example | 45 |
| `examples/ros2-live.mjs` | (root) | examples | example | 66 |
| `examples/ros2-record.mjs` | (root) | examples | example | 75 |
| `examples/skin-impact.mjs` | (root) | examples | example | 29 |
| `examples/soft-body.ts` | (root) | examples | example | 74 |
| `examples/soft-cluster-joint.ts` | (root) | examples | example | 49 |
| `examples/soft-cluster.ts` | (root) | examples | example | 62 |
| `examples/soft-deformable.ts` | (root) | examples | example | 69 |
| `examples/soft-recovery.ts` | (root) | examples | example | 109 |
| `examples/soft-skin.ts` | (root) | examples | example | 87 |
| `examples/soft-surface.ts` | (root) | examples | example | 52 |
| `examples/soil-layers.mjs` | (root) | examples | example | 35 |
| `examples/soil-roller.mjs` | (root) | examples | example | 34 |
| `examples/soil-split.mjs` | (root) | examples | example | 28 |
| `examples/solver-worker.mjs` | (root) | examples | example | 7 |
| `examples/sparse-planar-beam.ts` | (root) | examples | example | 35 |
| `examples/sparse-spatial-beam.ts` | (root) | examples | example | 47 |
| `examples/spatial-beam.ts` | (root) | examples | example | 38 |
| `examples/spatial-shell.ts` | (root) | examples | example | 38 |
| `examples/voxels.ts` | (root) | examples | example | 71 |
| `examples/webgpu-fluid-paddle.mjs` | (root) | examples | example | 49 |
| `examples/webgpu-particles.mjs` | (root) | examples | example | 150 |
| `functions/bun-test-preload.ts` | @danielsimonjr/physjs | src | orphan | 9 |
| `functions/src/acquisition.ts` | @danielsimonjr/physjs | src | reachable | 596 |
| `functions/src/articulated-track.ts` | @danielsimonjr/physjs | src | reachable | 598 |
| `functions/src/box-contacts.ts` | @danielsimonjr/physjs | src | reachable | 224 |
| `functions/src/box-continuous.ts` | @danielsimonjr/physjs | src | reachable | 301 |
| `functions/src/box-events.ts` | @danielsimonjr/physjs | src | reachable | 174 |
| `functions/src/box-filters.ts` | @danielsimonjr/physjs | src | reachable | 148 |
| `functions/src/box-geometry.ts` | @danielsimonjr/physjs | src | reachable | 387 |
| `functions/src/box-inertia.ts` | @danielsimonjr/physjs | src | reachable | 115 |
| `functions/src/box-joint-image.ts` | @danielsimonjr/physjs | src | reachable | 120 |
| `functions/src/box-joints.ts` | @danielsimonjr/physjs | src | reachable | 708 |
| `functions/src/box-mass.ts` | @danielsimonjr/physjs | src | reachable | 511 |
| `functions/src/box-material.ts` | @danielsimonjr/physjs | src | reachable | 219 |
| `functions/src/box-patch.ts` | @danielsimonjr/physjs | src | reachable | 230 |
| `functions/src/box-queries.ts` | @danielsimonjr/physjs | src | reachable | 309 |
| `functions/src/box-recording.ts` | @danielsimonjr/physjs | src | reachable | 1164 |
| `functions/src/box-safety.ts` | @danielsimonjr/physjs | src | reachable | 109 |
| `functions/src/box-snapshot.ts` | @danielsimonjr/physjs | src | reachable | 1042 |
| `functions/src/box-wind.ts` | @danielsimonjr/physjs | src | reachable | 219 |
| `functions/src/box-world.ts` | @danielsimonjr/physjs | src | reachable | 179 |
| `functions/src/collision/broadphase.ts` | @danielsimonjr/physjs | src | reachable | 270 |
| `functions/src/collision/chain.ts` | @danielsimonjr/physjs | src | reachable | 106 |
| `functions/src/collision/compound-faces.ts` | @danielsimonjr/physjs | src | reachable | 192 |
| `functions/src/collision/contacts.ts` | @danielsimonjr/physjs | src | reachable | 273 |
| `functions/src/collision/decompose-planar.ts` | @danielsimonjr/physjs | src | reachable | 172 |
| `functions/src/collision/decompose-volume.ts` | @danielsimonjr/physjs | src | reachable | 394 |
| `functions/src/collision/decomposition.ts` | @danielsimonjr/physjs | src | reachable | 259 |
| `functions/src/collision/dynamic-tree.ts` | @danielsimonjr/physjs | src | reachable | 300 |
| `functions/src/collision/gjk.ts` | @danielsimonjr/physjs | src | reachable | 299 |
| `functions/src/collision/half-space.ts` | @danielsimonjr/physjs | src | reachable | 94 |
| `functions/src/collision/hull.ts` | @danielsimonjr/physjs | src | reachable | 130 |
| `functions/src/collision/interaction.ts` | @danielsimonjr/physjs | src | reachable | 60 |
| `functions/src/collision/jobs.ts` | @danielsimonjr/physjs | src | reachable | 122 |
| `functions/src/collision/kernels.ts` | @danielsimonjr/physjs | src | reachable | 181 |
| `functions/src/collision/kernels2d.ts` | @danielsimonjr/physjs | src | reachable | 136 |
| `functions/src/collision/narrowphase.ts` | @danielsimonjr/physjs | src | reachable | 332 |
| `functions/src/collision/offset-ray.ts` | @danielsimonjr/physjs | src | reachable | 36 |
| `functions/src/collision/planar.ts` | @danielsimonjr/physjs | src | reachable | 158 |
| `functions/src/collision/planes.ts` | @danielsimonjr/physjs | src | reachable | 125 |
| `functions/src/collision/pose.ts` | @danielsimonjr/physjs | src | reachable | 76 |
| `functions/src/collision/proxy.ts` | @danielsimonjr/physjs | src | reachable | 113 |
| `functions/src/collision/queries.ts` | @danielsimonjr/physjs | src | reachable | 537 |
| `functions/src/collision/query-index.ts` | @danielsimonjr/physjs | src | reachable | 270 |
| `functions/src/collision/recycle.ts` | @danielsimonjr/physjs | src | reachable | 114 |
| `functions/src/collision/rigid-sweep.ts` | @danielsimonjr/physjs | src | reachable | 386 |
| `functions/src/collision/rotation-curve.ts` | @danielsimonjr/physjs | src | reachable | 49 |
| `functions/src/collision/round.ts` | @danielsimonjr/physjs | src | reachable | 119 |
| `functions/src/collision/rounded-cone.ts` | @danielsimonjr/physjs | src | reachable | 112 |
| `functions/src/collision/rounded-hull-mass.ts` | @danielsimonjr/physjs | src | reachable | 112 |
| `functions/src/collision/rounded-hull.ts` | @danielsimonjr/physjs | src | reachable | 159 |
| `functions/src/collision/rounded-mass.ts` | @danielsimonjr/physjs | src | reachable | 182 |
| `functions/src/collision/rounded.ts` | @danielsimonjr/physjs | src | reachable | 181 |
| `functions/src/collision/shape-kernels.ts` | @danielsimonjr/physjs | src | reachable | 40 |
| `functions/src/collision/shape-pair.ts` | @danielsimonjr/physjs | src | reachable | 265 |
| `functions/src/collision/shapes.ts` | @danielsimonjr/physjs | src | reachable | 87 |
| `functions/src/collision/simplex-cache.ts` | @danielsimonjr/physjs | src | reachable | 113 |
| `functions/src/collision/skin.ts` | @danielsimonjr/physjs | src | reachable | 17 |
| `functions/src/collision/surface-contact.ts` | @danielsimonjr/physjs | src | reachable | 44 |
| `functions/src/collision/surface-kernels.ts` | @danielsimonjr/physjs | src | reachable | 81 |
| `functions/src/collision/sweep-target.ts` | @danielsimonjr/physjs | src | reachable | 20 |
| `functions/src/collision/sweep.ts` | @danielsimonjr/physjs | src | reachable | 69 |
| `functions/src/collision/terrain.ts` | @danielsimonjr/physjs | src | reachable | 239 |
| `functions/src/collision/vector.ts` | @danielsimonjr/physjs | src | reachable | 44 |
| `functions/src/collision/voxel-contact.ts` | @danielsimonjr/physjs | src | reachable | 129 |
| `functions/src/continuum/adaptive-spatial.ts` | @danielsimonjr/physjs | src | reachable | 291 |
| `functions/src/continuum/adaptive.ts` | @danielsimonjr/physjs | src | reachable | 416 |
| `functions/src/continuum/beam-geometry.ts` | @danielsimonjr/physjs | src | reachable | 24 |
| `functions/src/continuum/cohesive.ts` | @danielsimonjr/physjs | src | reachable | 351 |
| `functions/src/continuum/common.ts` | @danielsimonjr/physjs | src | reachable | 29 |
| `functions/src/continuum/corotational.ts` | @danielsimonjr/physjs | src | reachable | 208 |
| `functions/src/continuum/coupling.ts` | @danielsimonjr/physjs | src | reachable | 91 |
| `functions/src/continuum/drucker-prager.ts` | @danielsimonjr/physjs | src | reachable | 187 |
| `functions/src/continuum/finite-plastic.ts` | @danielsimonjr/physjs | src | reachable | 552 |
| `functions/src/continuum/fluid-boundary.ts` | @danielsimonjr/physjs | src | reachable | 328 |
| `functions/src/continuum/fluid-markers.ts` | @danielsimonjr/physjs | src | reachable | 181 |
| `functions/src/continuum/fluid.ts` | @danielsimonjr/physjs | src | reachable | 213 |
| `functions/src/continuum/frame.ts` | @danielsimonjr/physjs | src | reachable | 248 |
| `functions/src/continuum/granular.ts` | @danielsimonjr/physjs | src | reachable | 170 |
| `functions/src/continuum/index.ts` | @danielsimonjr/physjs | src | reachable | 262 |
| `functions/src/continuum/laminate.ts` | @danielsimonjr/physjs | src | reachable | 215 |
| `functions/src/continuum/linear.ts` | @danielsimonjr/physjs | src | reachable | 79 |
| `functions/src/continuum/modes.ts` | @danielsimonjr/physjs | src | reachable | 26 |
| `functions/src/continuum/neighbors.ts` | @danielsimonjr/physjs | src | reachable | 31 |
| `functions/src/continuum/nonlinear.ts` | @danielsimonjr/physjs | src | reachable | 266 |
| `functions/src/continuum/particle-shader.ts` | @danielsimonjr/physjs | src | reachable | 259 |
| `functions/src/continuum/peridynamics.ts` | @danielsimonjr/physjs | src | reachable | 322 |
| `functions/src/continuum/planar-beam.ts` | @danielsimonjr/physjs | src | reachable | 453 |
| `functions/src/continuum/plastic.ts` | @danielsimonjr/physjs | src | reachable | 543 |
| `functions/src/continuum/quadratic-tetra.ts` | @danielsimonjr/physjs | src | reachable | 341 |
| `functions/src/continuum/shell-reference.ts` | @danielsimonjr/physjs | src | reachable | 128 |
| `functions/src/continuum/shell.ts` | @danielsimonjr/physjs | src | reachable | 414 |
| `functions/src/continuum/soft-axial-overlap.ts` | @danielsimonjr/physjs | src | reachable | 313 |
| `functions/src/continuum/soft-ball-overlap.ts` | @danielsimonjr/physjs | src | reachable | 202 |
| `functions/src/continuum/soft-binding.ts` | @danielsimonjr/physjs | src | reachable | 422 |
| `functions/src/continuum/soft-body.ts` | @danielsimonjr/physjs | src | reachable | 451 |
| `functions/src/continuum/soft-cluster-constraint.ts` | @danielsimonjr/physjs | src | reachable | 361 |
| `functions/src/continuum/soft-cluster-drive.ts` | @danielsimonjr/physjs | src | reachable | 137 |
| `functions/src/continuum/soft-cluster-frame.ts` | @danielsimonjr/physjs | src | reachable | 123 |
| `functions/src/continuum/soft-cluster-joint.ts` | @danielsimonjr/physjs | src | reachable | 451 |
| `functions/src/continuum/soft-cluster.ts` | @danielsimonjr/physjs | src | reachable | 282 |
| `functions/src/continuum/soft-contact.ts` | @danielsimonjr/physjs | src | reachable | 215 |
| `functions/src/continuum/soft-cut.ts` | @danielsimonjr/physjs | src | reachable | 131 |
| `functions/src/continuum/soft-deformable.ts` | @danielsimonjr/physjs | src | reachable | 279 |
| `functions/src/continuum/soft-mesh.ts` | @danielsimonjr/physjs | src | reachable | 189 |
| `functions/src/continuum/soft-overlap.ts` | @danielsimonjr/physjs | src | reachable | 281 |
| `functions/src/continuum/soft-recovery.ts` | @danielsimonjr/physjs | src | reachable | 320 |
| `functions/src/continuum/soft-rigid-overlap.ts` | @danielsimonjr/physjs | src | reachable | 142 |
| `functions/src/continuum/soft-skin-query.ts` | @danielsimonjr/physjs | src | reachable | 159 |
| `functions/src/continuum/soft-skin.ts` | @danielsimonjr/physjs | src | reachable | 291 |
| `functions/src/continuum/soft-step.ts` | @danielsimonjr/physjs | src | reachable | 470 |
| `functions/src/continuum/soft-surface.ts` | @danielsimonjr/physjs | src | reachable | 584 |
| `functions/src/continuum/soft-volume.ts` | @danielsimonjr/physjs | src | reachable | 119 |
| `functions/src/continuum/solid.ts` | @danielsimonjr/physjs | src | reachable | 549 |
| `functions/src/continuum/sparse-lu.ts` | @danielsimonjr/physjs | src | reachable | 67 |
| `functions/src/continuum/sparse-modes.ts` | @danielsimonjr/physjs | src | reachable | 319 |
| `functions/src/continuum/sparse-solver.ts` | @danielsimonjr/physjs | src | reachable | 232 |
| `functions/src/continuum/spatial-beam.ts` | @danielsimonjr/physjs | src | reachable | 194 |
| `functions/src/continuum/spatial-element.ts` | @danielsimonjr/physjs | src | reachable | 214 |
| `functions/src/continuum/spatial-linear.ts` | @danielsimonjr/physjs | src | reachable | 142 |
| `functions/src/continuum/spatial-shell.ts` | @danielsimonjr/physjs | src | reachable | 608 |
| `functions/src/continuum/spatial-system.ts` | @danielsimonjr/physjs | src | reachable | 467 |
| `functions/src/continuum/structure.ts` | @danielsimonjr/physjs | src | reachable | 491 |
| `functions/src/continuum/webgpu.ts` | @danielsimonjr/physjs | src | reachable | 385 |
| `functions/src/diagnostics.ts` | @danielsimonjr/physjs | src | reachable | 464 |
| `functions/src/dynamics/actions.ts` | @danielsimonjr/physjs | src | reachable | 184 |
| `functions/src/dynamics/contact-response.ts` | @danielsimonjr/physjs | src | reachable | 95 |
| `functions/src/dynamics/controller.ts` | @danielsimonjr/physjs | src | reachable | 395 |
| `functions/src/dynamics/friction-cone.ts` | @danielsimonjr/physjs | src | reachable | 24 |
| `functions/src/dynamics/integrators.ts` | @danielsimonjr/physjs | src | reachable | 136 |
| `functions/src/dynamics/islands.ts` | @danielsimonjr/physjs | src | reachable | 86 |
| `functions/src/dynamics/loads.ts` | @danielsimonjr/physjs | src | reachable | 37 |
| `functions/src/dynamics/partition.ts` | @danielsimonjr/physjs | src | reachable | 87 |
| `functions/src/dynamics/pending-loads.ts` | @danielsimonjr/physjs | src | reachable | 69 |
| `functions/src/dynamics/rolling.ts` | @danielsimonjr/physjs | src | reachable | 235 |
| `functions/src/dynamics/sample.ts` | @danielsimonjr/physjs | src | reachable | 104 |
| `functions/src/dynamics/sleep.ts` | @danielsimonjr/physjs | src | reachable | 117 |
| `functions/src/dynamics/solver.ts` | @danielsimonjr/physjs | src | reachable | 959 |
| `functions/src/fmi/coupling.ts` | @danielsimonjr/physjs | src | reachable | 130 |
| `functions/src/fmi/description.ts` | @danielsimonjr/physjs | src | reachable | 127 |
| `functions/src/fmi/index.ts` | @danielsimonjr/physjs | src | reachable | 4 |
| `functions/src/fmi/instance.ts` | @danielsimonjr/physjs | src | reachable | 146 |
| `functions/src/fmi/session.ts` | @danielsimonjr/physjs | src | reachable | 195 |
| `functions/src/geomagnetic.ts` | @danielsimonjr/physjs | src | reachable | 164 |
| `functions/src/hydraulic-step.ts` | @danielsimonjr/physjs | src | reachable | 197 |
| `functions/src/hydraulics.ts` | @danielsimonjr/physjs | src | reachable | 394 |
| `functions/src/index.ts` | @danielsimonjr/physjs | src | build-entry | 344 |
| `functions/src/instrument-options.ts` | @danielsimonjr/physjs | src | reachable | 57 |
| `functions/src/instruments.ts` | @danielsimonjr/physjs | src | reachable | 311 |
| `functions/src/joints/axes.ts` | @danielsimonjr/physjs | src | reachable | 197 |
| `functions/src/joints/clutch.ts` | @danielsimonjr/physjs | src | reachable | 149 |
| `functions/src/joints/coordinates.ts` | @danielsimonjr/physjs | src | reachable | 72 |
| `functions/src/joints/joints.ts` | @danielsimonjr/physjs | src | reachable | 786 |
| `functions/src/joints/mimic.ts` | @danielsimonjr/physjs | src | reachable | 136 |
| `functions/src/joints/planetary.ts` | @danielsimonjr/physjs | src | reachable | 115 |
| `functions/src/joints/rows.ts` | @danielsimonjr/physjs | src | reachable | 918 |
| `functions/src/joints/settings.ts` | @danielsimonjr/physjs | src | reachable | 334 |
| `functions/src/joints/shafts.ts` | @danielsimonjr/physjs | src | reachable | 128 |
| `functions/src/joints/transmission.ts` | @danielsimonjr/physjs | src | reachable | 57 |
| `functions/src/multibody/acceleration.ts` | @danielsimonjr/physjs | src | reachable | 185 |
| `functions/src/multibody/cable-pulley.ts` | @danielsimonjr/physjs | src | reachable | 200 |
| `functions/src/multibody/contact.ts` | @danielsimonjr/physjs | src | reachable | 586 |
| `functions/src/multibody/continuous.ts` | @danielsimonjr/physjs | src | reachable | 278 |
| `functions/src/multibody/dynamics.ts` | @danielsimonjr/physjs | src | reachable | 336 |
| `functions/src/multibody/ik.ts` | @danielsimonjr/physjs | src | reachable | 241 |
| `functions/src/multibody/index.ts` | @danielsimonjr/physjs | src | reachable | 69 |
| `functions/src/multibody/integration.ts` | @danielsimonjr/physjs | src | reachable | 164 |
| `functions/src/multibody/loops.ts` | @danielsimonjr/physjs | src | reachable | 251 |
| `functions/src/multibody/model.ts` | @danielsimonjr/physjs | src | reachable | 608 |
| `functions/src/multibody/scene-cable.ts` | @danielsimonjr/physjs | src | reachable | 239 |
| `functions/src/multibody/scene-joints.ts` | @danielsimonjr/physjs | src | reachable | 356 |
| `functions/src/multibody/scene-rows.ts` | @danielsimonjr/physjs | src | reachable | 484 |
| `functions/src/multibody/scene.ts` | @danielsimonjr/physjs | src | reachable | 538 |
| `functions/src/multibody/spherical.ts` | @danielsimonjr/physjs | src | reachable | 63 |
| `functions/src/multibody/step.ts` | @danielsimonjr/physjs | src | reachable | 593 |
| `functions/src/multibody/warm-start.ts` | @danielsimonjr/physjs | src | reachable | 108 |
| `functions/src/navigation.ts` | @danielsimonjr/physjs | src | reachable | 144 |
| `functions/src/pid.ts` | @danielsimonjr/physjs | src | reachable | 231 |
| `functions/src/poses.ts` | @danielsimonjr/physjs | src | reachable | 128 |
| `functions/src/ros2/bridge.ts` | @danielsimonjr/physjs | src | reachable | 246 |
| `functions/src/ros2/mcap.ts` | @danielsimonjr/physjs | src | reachable | 189 |
| `functions/src/ros2/messages.ts` | @danielsimonjr/physjs | src | reachable | 302 |
| `functions/src/ros2/velocity.ts` | @danielsimonjr/physjs | src | reachable | 64 |
| `functions/src/ros2/writer.ts` | @danielsimonjr/physjs | src | reachable | 64 |
| `functions/src/scenario-snapshot.ts` | @danielsimonjr/physjs | src | reachable | 415 |
| `functions/src/scenario.ts` | @danielsimonjr/physjs | src | reachable | 649 |
| `functions/src/sensor-noise.ts` | @danielsimonjr/physjs | src | reachable | 79 |
| `functions/src/soft-cluster-scenario.ts` | @danielsimonjr/physjs | src | reachable | 292 |
| `functions/src/soft-scenario.ts` | @danielsimonjr/physjs | src | reachable | 236 |
| `functions/src/soil-flow.ts` | @danielsimonjr/physjs | src | reachable | 108 |
| `functions/src/soil-geometry.ts` | @danielsimonjr/physjs | src | reachable | 206 |
| `functions/src/soil-layers.ts` | @danielsimonjr/physjs | src | reachable | 154 |
| `functions/src/soil.ts` | @danielsimonjr/physjs | src | reachable | 786 |
| `functions/src/tensor.ts` | @danielsimonjr/physjs | src | reachable | 203 |
| `functions/src/tire-envelope.ts` | @danielsimonjr/physjs | src | reachable | 202 |
| `functions/src/tires.ts` | @danielsimonjr/physjs | src | reachable | 259 |
| `functions/src/tmeasy.ts` | @danielsimonjr/physjs | src | reachable | 339 |
| `functions/src/tracks.ts` | @danielsimonjr/physjs | src | reachable | 652 |
| `functions/src/urdf-coupled.ts` | @danielsimonjr/physjs | src | reachable | 263 |
| `functions/src/urdf-mesh.ts` | @danielsimonjr/physjs | src | reachable | 172 |
| `functions/src/urdf-motor.ts` | @danielsimonjr/physjs | src | reachable | 108 |
| `functions/src/urdf-transmission.ts` | @danielsimonjr/physjs | src | reachable | 138 |
| `functions/src/urdf.ts` | @danielsimonjr/physjs | src | reachable | 710 |
| `functions/src/vehicle-suspension.ts` | @danielsimonjr/physjs | src | reachable | 208 |
| `functions/src/vehicle.ts` | @danielsimonjr/physjs | src | reachable | 753 |
| `functions/src/wasm-bytes.ts` | @danielsimonjr/physjs | src | reachable | 5 |
| `functions/src/wasm.ts` | @danielsimonjr/physjs | src | reachable | 141 |
| `functions/src/wmm2025.ts` | @danielsimonjr/physjs | src | reachable | 95 |
| `functions/src/world/bodies.ts` | @danielsimonjr/physjs | src | reachable | 280 |
| `functions/src/world/body-solver.ts` | @danielsimonjr/physjs | src | reachable | 97 |
| `functions/src/world/chains.ts` | @danielsimonjr/physjs | src | reachable | 290 |
| `functions/src/world/collider-mass.ts` | @danielsimonjr/physjs | src | reachable | 89 |
| `functions/src/world/colliders.ts` | @danielsimonjr/physjs | src | reachable | 1356 |
| `functions/src/world/continuous.ts` | @danielsimonjr/physjs | src | reachable | 400 |
| `functions/src/world/create-world.ts` | @danielsimonjr/physjs | src | reachable | 127 |
| `functions/src/world/events.ts` | @danielsimonjr/physjs | src | reachable | 139 |
| `functions/src/world/handles.ts` | @danielsimonjr/physjs | src | reachable | 46 |
| `functions/src/world/island-step.ts` | @danielsimonjr/physjs | src | reachable | 239 |
| `functions/src/world/mass-frame.ts` | @danielsimonjr/physjs | src | reachable | 204 |
| `functions/src/world/mobility.ts` | @danielsimonjr/physjs | src | reachable | 178 |
| `functions/src/world/observations.ts` | @danielsimonjr/physjs | src | reachable | 185 |
| `functions/src/world/parallel.ts` | @danielsimonjr/physjs | src | reachable | 215 |
| `functions/src/world/planar.ts` | @danielsimonjr/physjs | src | reachable | 123 |
| `functions/src/world/snapshot.ts` | @danielsimonjr/physjs | src | reachable | 277 |
| `functions/src/world/step.ts` | @danielsimonjr/physjs | src | reachable | 337 |
| `functions/src/world/storage.ts` | @danielsimonjr/physjs | src | reachable | 100 |
| `functions/src/world/targets.ts` | @danielsimonjr/physjs | src | reachable | 80 |
| `functions/src/world/validate.ts` | @danielsimonjr/physjs | src | reachable | 107 |
| `functions/src/world/voxels.ts` | @danielsimonjr/physjs | src | reachable | 626 |
| `functions/tests/acquisition.test.ts` | @danielsimonjr/physjs | tests | test | 339 |
| `functions/tests/active-collision.test.ts` | @danielsimonjr/physjs | tests | test | 596 |
| `functions/tests/adaptive-spatial.test.ts` | @danielsimonjr/physjs | tests | test | 440 |
| `functions/tests/adaptive.test.ts` | @danielsimonjr/physjs | tests | test | 310 |
| `functions/tests/angular-locks.test.ts` | @danielsimonjr/physjs | tests | test | 350 |
| `functions/tests/articulated-track.test.ts` | @danielsimonjr/physjs | tests | test | 211 |
| `functions/tests/automatic-mass.test.ts` | @danielsimonjr/physjs | tests | test | 318 |
| `functions/tests/body-ccd.test.ts` | @danielsimonjr/physjs | tests | test | 176 |
| `functions/tests/body-enabled.test.ts` | @danielsimonjr/physjs | tests | test | 309 |
| `functions/tests/body-solver.test.ts` | @danielsimonjr/physjs | tests | test | 219 |
| `functions/tests/box-body.test.ts` | @danielsimonjr/physjs | tests | test | 99 |
| `functions/tests/box-contacts.test.ts` | @danielsimonjr/physjs | tests | test | 152 |
| `functions/tests/box-continuous.test.ts` | @danielsimonjr/physjs | tests | test | 163 |
| `functions/tests/box-deferred-mass.test.ts` | @danielsimonjr/physjs | tests | test | 172 |
| `functions/tests/box-disabled.test.ts` | @danielsimonjr/physjs | tests | test | 162 |
| `functions/tests/box-embedded.test.ts` | @danielsimonjr/physjs | tests | test | 208 |
| `functions/tests/box-filter-width.test.ts` | @danielsimonjr/physjs | tests | test | 90 |
| `functions/tests/box-filters.test.ts` | @danielsimonjr/physjs | tests | test | 193 |
| `functions/tests/box-frame.ts` | @danielsimonjr/physjs | tests | test | 15 |
| `functions/tests/box-geometry.test.ts` | @danielsimonjr/physjs | tests | test | 200 |
| `functions/tests/box-joints.test.ts` | @danielsimonjr/physjs | tests | test | 290 |
| `functions/tests/box-mass.test.ts` | @danielsimonjr/physjs | tests | test | 145 |
| `functions/tests/box-material.test.ts` | @danielsimonjr/physjs | tests | test | 256 |
| `functions/tests/box-opcodes.test.ts` | @danielsimonjr/physjs | tests | test | 39 |
| `functions/tests/box-patch.test.ts` | @danielsimonjr/physjs | tests | test | 228 |
| `functions/tests/box-queries.test.ts` | @danielsimonjr/physjs | tests | test | 186 |
| `functions/tests/box-recording.test.ts` | @danielsimonjr/physjs | tests | test | 185 |
| `functions/tests/box-recovery.test.ts` | @danielsimonjr/physjs | tests | test | 174 |
| `functions/tests/box-sensor-sweep.test.ts` | @danielsimonjr/physjs | tests | test | 198 |
| `functions/tests/box-shapes.test.ts` | @danielsimonjr/physjs | tests | test | 106 |
| `functions/tests/box-singular-inertia.test.ts` | @danielsimonjr/physjs | tests | test | 124 |
| `functions/tests/box-sleeping-inertia.test.ts` | @danielsimonjr/physjs | tests | test | 64 |
| `functions/tests/box-slot-zero.test.ts` | @danielsimonjr/physjs | tests | test | 192 |
| `functions/tests/box-snapshot.test.ts` | @danielsimonjr/physjs | tests | test | 202 |
| `functions/tests/box-world.test.ts` | @danielsimonjr/physjs | tests | test | 123 |
| `functions/tests/chain-scenarios.test.ts` | @danielsimonjr/physjs | tests | test | 289 |
| `functions/tests/chain.test.ts` | @danielsimonjr/physjs | tests | test | 218 |
| `functions/tests/character-reference.test.ts` | @danielsimonjr/physjs | tests | test | 96 |
| `functions/tests/character.test.ts` | @danielsimonjr/physjs | tests | test | 97 |
| `functions/tests/clutch.test.ts` | @danielsimonjr/physjs | tests | test | 455 |
| `functions/tests/cohesive.test.ts` | @danielsimonjr/physjs | tests | test | 387 |
| `functions/tests/collider-inertia.test.ts` | @danielsimonjr/physjs | tests | test | 254 |
| `functions/tests/colliders.test.ts` | @danielsimonjr/physjs | tests | test | 103 |
| `functions/tests/collision-properties.test.ts` | @danielsimonjr/physjs | tests | test | 145 |
| `functions/tests/collision.test.ts` | @danielsimonjr/physjs | tests | test | 307 |
| `functions/tests/compound-faces.test.ts` | @danielsimonjr/physjs | tests | test | 288 |
| `functions/tests/constraints.test.ts` | @danielsimonjr/physjs | tests | test | 480 |
| `functions/tests/contact-skin.test.ts` | @danielsimonjr/physjs | tests | test | 415 |
| `functions/tests/continuum.test.ts` | @danielsimonjr/physjs | tests | test | 268 |
| `functions/tests/corotational-chrono.test.ts` | @danielsimonjr/physjs | tests | test | 171 |
| `functions/tests/corotational.test.ts` | @danielsimonjr/physjs | tests | test | 347 |
| `functions/tests/curved-shell.test.ts` | @danielsimonjr/physjs | tests | test | 409 |
| `functions/tests/decomposition.test.ts` | @danielsimonjr/physjs | tests | test | 450 |
| `functions/tests/diagnostics.test.ts` | @danielsimonjr/physjs | tests | test | 159 |
| `functions/tests/dilation-chrono.test.ts` | @danielsimonjr/physjs | tests | test | 141 |
| `functions/tests/dilation.test.ts` | @danielsimonjr/physjs | tests | test | 540 |
| `functions/tests/drucker-prager.test.ts` | @danielsimonjr/physjs | tests | test | 453 |
| `functions/tests/dynamic-tree.test.ts` | @danielsimonjr/physjs | tests | test | 190 |
| `functions/tests/endpoint-sweep.test.ts` | @danielsimonjr/physjs | tests | test | 316 |
| `functions/tests/finite-plastic-volume.test.ts` | @danielsimonjr/physjs | tests | test | 288 |
| `functions/tests/finite-plastic.test.ts` | @danielsimonjr/physjs | tests | test | 485 |
| `functions/tests/fixtures/island-worker.ts` | @danielsimonjr/physjs | tests | test | 6 |
| `functions/tests/fixtures/web-island-worker.ts` | @danielsimonjr/physjs | tests | test | 7 |
| `functions/tests/fluid-boundary.test.ts` | @danielsimonjr/physjs | tests | test | 327 |
| `functions/tests/fmi3.test.ts` | @danielsimonjr/physjs | tests | test | 361 |
| `functions/tests/frame.test.ts` | @danielsimonjr/physjs | tests | test | 158 |
| `functions/tests/generic-joints.test.ts` | @danielsimonjr/physjs | tests | test | 405 |
| `functions/tests/generic-turns.test.ts` | @danielsimonjr/physjs | tests | test | 311 |
| `functions/tests/geomagnetic.test.ts` | @danielsimonjr/physjs | tests | test | 158 |
| `functions/tests/geometry-edits.test.ts` | @danielsimonjr/physjs | tests | test | 435 |
| `functions/tests/half-space.test.ts` | @danielsimonjr/physjs | tests | test | 399 |
| `functions/tests/hydraulic-step.test.ts` | @danielsimonjr/physjs | tests | test | 379 |
| `functions/tests/hydraulics.test.ts` | @danielsimonjr/physjs | tests | test | 187 |
| `functions/tests/index.test.ts` | @danielsimonjr/physjs | tests | test | 14 |
| `functions/tests/instruments.test.ts` | @danielsimonjr/physjs | tests | test | 142 |
| `functions/tests/interactions.test.ts` | @danielsimonjr/physjs | tests | test | 274 |
| `functions/tests/island-substeps.test.ts` | @danielsimonjr/physjs | tests | test | 385 |
| `functions/tests/joint-controls.test.ts` | @danielsimonjr/physjs | tests | test | 297 |
| `functions/tests/joint-springs.test.ts` | @danielsimonjr/physjs | tests | test | 210 |
| `functions/tests/joints.test.ts` | @danielsimonjr/physjs | tests | test | 233 |
| `functions/tests/laminate.test.ts` | @danielsimonjr/physjs | tests | test | 253 |
| `functions/tests/materials.test.ts` | @danielsimonjr/physjs | tests | test | 95 |
| `functions/tests/mobility.test.ts` | @danielsimonjr/physjs | tests | test | 83 |
| `functions/tests/motion.test.ts` | @danielsimonjr/physjs | tests | test | 320 |
| `functions/tests/mover-planes.test.ts` | @danielsimonjr/physjs | tests | test | 218 |
| `functions/tests/multibody-acceleration.test.ts` | @danielsimonjr/physjs | tests | test | 403 |
| `functions/tests/multibody-cable-pulleys.test.ts` | @danielsimonjr/physjs | tests | test | 422 |
| `functions/tests/multibody-cable.test.ts` | @danielsimonjr/physjs | tests | test | 436 |
| `functions/tests/multibody-contact.test.ts` | @danielsimonjr/physjs | tests | test | 539 |
| `functions/tests/multibody-continuous.test.ts` | @danielsimonjr/physjs | tests | test | 392 |
| `functions/tests/multibody-locks.test.ts` | @danielsimonjr/physjs | tests | test | 164 |
| `functions/tests/multibody-loops.test.ts` | @danielsimonjr/physjs | tests | test | 315 |
| `functions/tests/multibody-scene-controls.test.ts` | @danielsimonjr/physjs | tests | test | 285 |
| `functions/tests/multibody-scene-joints.test.ts` | @danielsimonjr/physjs | tests | test | 328 |
| `functions/tests/multibody-scenes.test.ts` | @danielsimonjr/physjs | tests | test | 340 |
| `functions/tests/multibody-spherical.test.ts` | @danielsimonjr/physjs | tests | test | 409 |
| `functions/tests/multibody-stack.test.ts` | @danielsimonjr/physjs | tests | test | 346 |
| `functions/tests/multibody-transmissions.test.ts` | @danielsimonjr/physjs | tests | test | 295 |
| `functions/tests/multibody-warm.test.ts` | @danielsimonjr/physjs | tests | test | 344 |
| `functions/tests/multibody.test.ts` | @danielsimonjr/physjs | tests | test | 540 |
| `functions/tests/navigation.test.ts` | @danielsimonjr/physjs | tests | test | 110 |
| `functions/tests/observations.test.ts` | @danielsimonjr/physjs | tests | test | 152 |
| `functions/tests/owned-chain.test.ts` | @danielsimonjr/physjs | tests | test | 486 |
| `functions/tests/parallel.test.ts` | @danielsimonjr/physjs | tests | test | 389 |
| `functions/tests/peridynamics.test.ts` | @danielsimonjr/physjs | tests | test | 178 |
| `functions/tests/persistence.test.ts` | @danielsimonjr/physjs | tests | test | 64 |
| `functions/tests/persistent-resistance.test.ts` | @danielsimonjr/physjs | tests | test | 386 |
| `functions/tests/pid.test.ts` | @danielsimonjr/physjs | tests | test | 163 |
| `functions/tests/planar-beam.test.ts` | @danielsimonjr/physjs | tests | test | 268 |
| `functions/tests/planar-contacts.test.ts` | @danielsimonjr/physjs | tests | test | 62 |
| `functions/tests/planar.test.ts` | @danielsimonjr/physjs | tests | test | 230 |
| `functions/tests/planetary.test.ts` | @danielsimonjr/physjs | tests | test | 378 |
| `functions/tests/plastic-cube.ts` | @danielsimonjr/physjs | tests | test | 23 |
| `functions/tests/plastic.test.ts` | @danielsimonjr/physjs | tests | test | 336 |
| `functions/tests/poses.test.ts` | @danielsimonjr/physjs | tests | test | 63 |
| `functions/tests/quadratic-bending.test.ts` | @danielsimonjr/physjs | tests | test | 146 |
| `functions/tests/quadratic-tetra-chrono.test.ts` | @danielsimonjr/physjs | tests | test | 135 |
| `functions/tests/quadratic-tetra.test.ts` | @danielsimonjr/physjs | tests | test | 435 |
| `functions/tests/query-index.test.ts` | @danielsimonjr/physjs | tests | test | 133 |
| `functions/tests/recycling.test.ts` | @danielsimonjr/physjs | tests | test | 100 |
| `functions/tests/reference-axes.test.ts` | @danielsimonjr/physjs | tests | test | 88 |
| `functions/tests/reference-events.test.ts` | @danielsimonjr/physjs | tests | test | 164 |
| `functions/tests/reference-fea.test.ts` | @danielsimonjr/physjs | tests | test | 59 |
| `functions/tests/reference-impact.test.ts` | @danielsimonjr/physjs | tests | test | 70 |
| `functions/tests/reference-mechanisms.test.ts` | @danielsimonjr/physjs | tests | test | 125 |
| `functions/tests/reference-mixed.test.ts` | @danielsimonjr/physjs | tests | test | 148 |
| `functions/tests/reference-oblique.test.ts` | @danielsimonjr/physjs | tests | test | 125 |
| `functions/tests/reference-recycling.test.ts` | @danielsimonjr/physjs | tests | test | 283 |
| `functions/tests/reference-soil.test.ts` | @danielsimonjr/physjs | tests | test | 44 |
| `functions/tests/rolling-resistance.test.ts` | @danielsimonjr/physjs | tests | test | 267 |
| `functions/tests/ros2-bridge.test.ts` | @danielsimonjr/physjs | tests | test | 237 |
| `functions/tests/ros2-drive.test.ts` | @danielsimonjr/physjs | tests | test | 82 |
| `functions/tests/ros2-sensors.test.ts` | @danielsimonjr/physjs | tests | test | 123 |
| `functions/tests/ros2.test.ts` | @danielsimonjr/physjs | tests | test | 168 |
| `functions/tests/rotation-observations.test.ts` | @danielsimonjr/physjs | tests | test | 100 |
| `functions/tests/rotation.test.ts` | @danielsimonjr/physjs | tests | test | 104 |
| `functions/tests/round.test.ts` | @danielsimonjr/physjs | tests | test | 39 |
| `functions/tests/rounded-core-mass.test.ts` | @danielsimonjr/physjs | tests | test | 221 |
| `functions/tests/rounded-solids.test.ts` | @danielsimonjr/physjs | tests | test | 428 |
| `functions/tests/rounded.test.ts` | @danielsimonjr/physjs | tests | test | 418 |
| `functions/tests/scenario.test.ts` | @danielsimonjr/physjs | tests | test | 77 |
| `functions/tests/shaft-break.test.ts` | @danielsimonjr/physjs | tests | test | 132 |
| `functions/tests/shape-pair.test.ts` | @danielsimonjr/physjs | tests | test | 350 |
| `functions/tests/shapes.test.ts` | @danielsimonjr/physjs | tests | test | 31 |
| `functions/tests/shell.test.ts` | @danielsimonjr/physjs | tests | test | 128 |
| `functions/tests/simplex-cache.test.ts` | @danielsimonjr/physjs | tests | test | 297 |
| `functions/tests/soft-axial-recovery.test.ts` | @danielsimonjr/physjs | tests | test | 218 |
| `functions/tests/soft-body.test.ts` | @danielsimonjr/physjs | tests | test | 471 |
| `functions/tests/soft-cluster-drive.test.ts` | @danielsimonjr/physjs | tests | test | 292 |
| `functions/tests/soft-cluster-joint-scenario.test.ts` | @danielsimonjr/physjs | tests | test | 277 |
| `functions/tests/soft-cluster-joint.test.ts` | @danielsimonjr/physjs | tests | test | 419 |
| `functions/tests/soft-cluster-scenario.test.ts` | @danielsimonjr/physjs | tests | test | 316 |
| `functions/tests/soft-cluster-warm.test.ts` | @danielsimonjr/physjs | tests | test | 189 |
| `functions/tests/soft-cluster-winding.test.ts` | @danielsimonjr/physjs | tests | test | 298 |
| `functions/tests/soft-cluster.test.ts` | @danielsimonjr/physjs | tests | test | 363 |
| `functions/tests/soft-deformable.test.ts` | @danielsimonjr/physjs | tests | test | 404 |
| `functions/tests/soft-recovery.test.ts` | @danielsimonjr/physjs | tests | test | 659 |
| `functions/tests/soft-scenario.test.ts` | @danielsimonjr/physjs | tests | test | 169 |
| `functions/tests/soft-skin-contact.test.ts` | @danielsimonjr/physjs | tests | test | 339 |
| `functions/tests/soft-skin.test.ts` | @danielsimonjr/physjs | tests | test | 363 |
| `functions/tests/soft-surface.test.ts` | @danielsimonjr/physjs | tests | test | 399 |
| `functions/tests/soil-coupling.test.ts` | @danielsimonjr/physjs | tests | test | 219 |
| `functions/tests/soil-geometry.test.ts` | @danielsimonjr/physjs | tests | test | 179 |
| `functions/tests/soil-layers.test.ts` | @danielsimonjr/physjs | tests | test | 355 |
| `functions/tests/soil-materials.test.ts` | @danielsimonjr/physjs | tests | test | 254 |
| `functions/tests/soil.test.ts` | @danielsimonjr/physjs | tests | test | 227 |
| `functions/tests/solid.test.ts` | @danielsimonjr/physjs | tests | test | 193 |
| `functions/tests/solver.test.ts` | @danielsimonjr/physjs | tests | test | 215 |
| `functions/tests/sparse-modes.test.ts` | @danielsimonjr/physjs | tests | test | 241 |
| `functions/tests/sparse-planar-beam.test.ts` | @danielsimonjr/physjs | tests | test | 313 |
| `functions/tests/sparse-plastic.test.ts` | @danielsimonjr/physjs | tests | test | 358 |
| `functions/tests/sparse-solid.test.ts` | @danielsimonjr/physjs | tests | test | 274 |
| `functions/tests/sparse-spatial.test.ts` | @danielsimonjr/physjs | tests | test | 361 |
| `functions/tests/sparse-structure.test.ts` | @danielsimonjr/physjs | tests | test | 297 |
| `functions/tests/spatial-beam.test.ts` | @danielsimonjr/physjs | tests | test | 382 |
| `functions/tests/spatial-shell.test.ts` | @danielsimonjr/physjs | tests | test | 316 |
| `functions/tests/step.test.ts` | @danielsimonjr/physjs | tests | test | 208 |
| `functions/tests/tensor.test.ts` | @danielsimonjr/physjs | tests | test | 50 |
| `functions/tests/terrain.test.ts` | @danielsimonjr/physjs | tests | test | 162 |
| `functions/tests/tire-envelope.test.ts` | @danielsimonjr/physjs | tests | test | 482 |
| `functions/tests/tires.test.ts` | @danielsimonjr/physjs | tests | test | 279 |
| `functions/tests/tmeasy.test.ts` | @danielsimonjr/physjs | tests | test | 376 |
| `functions/tests/track-bogie.test.ts` | @danielsimonjr/physjs | tests | test | 190 |
| `functions/tests/track-suspension.test.ts` | @danielsimonjr/physjs | tests | test | 266 |
| `functions/tests/tracks.test.ts` | @danielsimonjr/physjs | tests | test | 374 |
| `functions/tests/transmission.test.ts` | @danielsimonjr/physjs | tests | test | 260 |
| `functions/tests/turns.test.ts` | @danielsimonjr/physjs | tests | test | 156 |
| `functions/tests/urdf-mimic.test.ts` | @danielsimonjr/physjs | tests | test | 720 |
| `functions/tests/urdf-paired.test.ts` | @danielsimonjr/physjs | tests | test | 294 |
| `functions/tests/urdf.test.ts` | @danielsimonjr/physjs | tests | test | 702 |
| `functions/tests/vehicle-scenarios.test.ts` | @danielsimonjr/physjs | tests | test | 167 |
| `functions/tests/vehicle-suspension.test.ts` | @danielsimonjr/physjs | tests | test | 442 |
| `functions/tests/vehicle.test.ts` | @danielsimonjr/physjs | tests | test | 200 |
| `functions/tests/voxel-coupling.test.ts` | @danielsimonjr/physjs | tests | test | 108 |
| `functions/tests/voxel-owners.test.ts` | @danielsimonjr/physjs | tests | test | 363 |
| `functions/tests/voxel-scenario.test.ts` | @danielsimonjr/physjs | tests | test | 93 |
| `functions/tests/voxel-shifts.test.ts` | @danielsimonjr/physjs | tests | test | 171 |
| `functions/tests/voxel-turn.test.ts` | @danielsimonjr/physjs | tests | test | 122 |
| `functions/tests/voxels.test.ts` | @danielsimonjr/physjs | tests | test | 485 |
| `functions/tests/wasm.test.ts` | @danielsimonjr/physjs | tests | test | 81 |
| `functions/tests/webgpu.test.ts` | @danielsimonjr/physjs | tests | test | 340 |
| `functions/tests/wind.test.ts` | @danielsimonjr/physjs | tests | test | 139 |
| `functions/tests/world.test.ts` | @danielsimonjr/physjs | tests | test | 212 |
| `functions/tsdown.config.ts` | @danielsimonjr/physjs | config | config | 18 |
| `functions/vitest.config.ts` | @danielsimonjr/physjs | config | config | 12 |
| `scripts/generate-site.mjs` | (root) | tools | tool | 84 |
| `scripts/site.mjs` | (root) | tools | tool | 150 |
| `scripts/verify-published.mjs` | (root) | tools | tool | 46 |
| `tests/consumer.ts` | (root) | tests | test | 418 |
| `tests/engine.test.ts` | (root) | tests | test | 124 |
| `tests/free-fall.test.ts` | (root) | tests | test | 17 |
| `tests/scientific.test.ts` | (root) | tests | test | 45 |
| `tests/site.test.ts` | (root) | tests | test | 34 |
| `tests/workspace.test.ts` | (root) | tests | test | 36 |
| `vitest.config.ts` | (root) | config | config | 14 |

## Skipped links

Links (symbolic links and junctions) that the census did not follow. A link can point to another repository, so no file behind a link is in this inventory or in the graph.

_None._

## Warnings

_None._
