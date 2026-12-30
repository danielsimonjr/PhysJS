# Offset bushings for spatial beams

A bushing joins two material frames with independent translation and rotation. It can represent a compliant mounting point, an elastic support, or an elastic joint between separate [spatial beams](SPATIAL_BEAMS.md). Run the [offset support example](../../examples/beam-bushing.ts) with `bun examples/beam-bushing.ts` after building.

```ts
const mount: SpatialBeamBushing = {
  nodes: [1, 2],
  position: [1, 0.1, 0],
  stiffness: [1000, 1300, 1100, 10, 12, 14],
  damping: [3, 4, 6, 0.25, 0.35, 0.3]
}
const model = createSparseSpatialBeam({ nodes, elements, bushings: [mount] })
stepSparseSpatialBeam(model, 0.002)
const [result] = spatialBeamBushingForces(model)
```

Use the same inputs in dense and sparse models, version 1 JSON/YAML and checkpoints. Zero-based `nodes` select A and B. Their reference positions can differ. `position` in metres and optional scalar-first unit quaternion `rotation` specify the common attachment in world coordinates before deformation. Each node carries its own offset rigidly. The axes used for all coefficients move with node B. If a node has no incident beam element, supply positive nodal mass and inertia, including on fixed supports. Models consisting solely of bushings can set `elements: []`.

## Coefficients and reporting

Use local translation XYZ then rotation XYZ. Give six nonnegative diagonal coefficients or a symmetric positive definite 6 × 6 matrix for `stiffness` and optional `damping`. Diagonal units are N/m, N m/rad, N s/m and N m s/rad respectively. A spherical bushing uses zero rotational coefficients. The optional `preload` is a six-vector of force and couple on A at the reference pose (N and N m). Set omitted coefficients to zero except for the required stiffness, which may itself be zero for a pure dashpot.

`spatialBeamBushingForces` reports each attachment's world location, local deformation and rate, local resisting force and torque on the B side, and the two applied world forces and moments about the corresponding nodes. The signature also accepts displacement, quaternion and velocity arrays after the model. `spatialBeamResponse` and `sparseSpatialBeamResponse` include elastic rows in `bushings` and the corresponding internal actions and tangent in the assembly. `spatialBeamDamping` includes bushing dashpots in the total, both derivatives and the mechanical power loss. Its station list describes the beam sections alone.

## Mechanics and limits

Write d = pA − pB for the world gap and R for the current B attachment orientation. The six elastic variables z are Rᵀ d and the principal rotation vector φ of A relative to B in that frame. Stored energy relative to the reference pose is ½ zᵀ K z − preloadᵀ z. The zero of energy is arbitrary and preloaded states can have negative relative energy. Damping uses the following rates in B axes, with point velocities including the rotating offsets.

```text
translation = Rᵀ (vA − vB − ωB × d)
spin        = Rᵀ (ωA − ωB)
```

The default `convention: 'energy'` maps the angular part of K z − preload to the torque conjugate to spin using the transpose of the inverse left Jacobian of φ. Damping acts directly on the two rates. The opposing forces share the application point pA, including B's balancing couple d × F. Net force and moment vanish, stored energy generates the elastic actions, and damping power is nonnegative. Local force and moment derivatives use independent left rotation increments and velocities. The implicit update additionally differentiates the angular velocity logarithm.

Use `convention: 'chrono-10'` to reproduce Chrono's separate force arms and direct rotation-vector torque. The moment at B then differs by −d × F even for a purely translational bushing. Total moment can be nonzero. With general angular stiffness the resulting torque need not be an energy gradient. Treat `energy` as a diagnostic in this convention. Reported viscous power is the actual mechanical loss and can be negative. The Newton solver uses residual reduction for this law.

The angular spring has a principal branch, without accumulated revolutions. Relative half-turns and detected branch jumps are rejected with rotational stiffness or moment preload. Refine load and time increments so the relative path can be resolved. Absolute nodal orientations can rotate freely. Plasticity, hysteresis, independent initial attachment orientations and direct rigid-World bushing links are outside this model.

## Comparison with Project Chrono 10.0.0

Native controls used two ChNodeFEAxyzrot nodes at X = −0.25 and 0.45 m, each 2 kg with isotropic inertia 0.5 kg m². The common attachment at (0.06, 0.2, −0.08) m had orientation Rz(0.5) Rx(−0.7) in radians. Compare ChLoadNodeXYZRotNodeXYZRotBushingSpherical, BushingMate and BushingGeneric with and without damping. Translation diagonals were (80, 130, 174) and (2, 5, 6), angular diagonals (15, 26, 34) and (0.8, 1.2, 1.6). Generic matrices also coupled the three force/rotation pairs and X/Z displacements with normalized off-diagonals 0.18, −0.24, 0.12 and 0.14. Apply native neutral force (0.8, −0.7, 0.5) and torque (0.35, 0.2, −0.25) in the generic controls.

Read native ComputeQ nodal loads, rotate the moments to world, and compare GetForce and GetTorque directly in B axes. For 78 imposed poses and rates, the compatibility law's largest component differences were 1.28e−13 N and 9.95e−14 N m. The energy convention matched the forces and differed by up to 23.66 N m in nodal moments. This includes large relative rotations and anisotropy.

The twelve free histories used twenty implicit Euler steps of 4 ms, zero gravity and a load (4, −7, 3) N on A for the first ten steps. Repeat with the attachment z coordinate and load z component zero and identity attachment orientation. Chrono used SparseQR and ChTimestepperEulerImplicit with absolute and relative tolerances 1e−12 and 1e−10. Both PhysJS Newton tolerances were 1e−11.

| Peak absolute component difference across 240 samples | Native bushing convention | Energy convention |
| --- | ---: | ---: |
| Position (m) | 2.10e−9 | 2.90e−7 |
| Quaternion | 6.59e−8 | 6.35e−6 |
| Linear velocity (m/s) | 1.05e−7 | 1.44e−5 |
| Angular velocity (rad/s) | 5.07e−6 | 5.06e−4 |
| Nodal force (N) | 8.04e−6 | 1.12e−3 |
| Nodal moment (N m) | 1.38e−5 | 6.97e−3 |

These figures use the ordinary PhysJS world angular momentum update. The optional [body-coordinate rule](BEAM_ROTORS.md) reduces the peak nodal moment difference with the native bushing convention to 1.91e−8 N m. For the undamped, coupled three-dimensional native trajectory, substituting native angular rates into the world torque balance gives a maximum residual of 9.48e−5 N m. Forming the difference in instantaneous node axes instead reduces it to 2.10e−14 N m. This difference in time integration remains even when imposed forces agree.

[Public tests](../../functions/tests/beam-bushing.test.ts) use 30 native records. They also check analytical eccentric support rotation, reactions, work, both tangents, adaptive rollback and dense/sparse restart. Native motion controls use two free nodes. Fixed supports are checked analytically.
