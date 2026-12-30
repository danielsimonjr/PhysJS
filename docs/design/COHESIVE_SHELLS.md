# Delamination between spatial shell panels

A cohesive interface connects two [finite-rotation shell](SPATIAL_SHELLS.md) elements. Their facing surfaces can open and slide. The undamaged interface carries tension, shear and compression. Beyond the peak traction it progressively loses tensile and shear stiffness. Complete separation costs the specified fracture energy per unit area. Closing the gap after rupture still activates a normal compression penalty. Add [`sliding`](SHELL_SLIDING.md) for finite sliding, recontact on neighboring panels and dry friction at fully released points.

## Peel a laminate from a substrate

Run `bun run build` and `bun examples/peel.ts`. The [YAML scenario](../../examples/peel.yaml) places four cross-ply panels above a fully restrained substrate. Each upper panel has two perfectly bonded plies. Four independently damageable interfaces join the strips over 1 m × 0.2 m. Nodes 10 and 11 form the moving clamp.

```ts
import { readFileSync } from 'node:fs';
import {
  loadContinuum, solveSpatialShell, spatialShellResponse,
} from '@danielsimonjr/physjs';

const s = loadContinuum(readFileSync('examples/peel.yaml', 'utf8'), 'yaml');
if (s.type !== 'spatial-shell') throw new Error('Expected a spatial shell');
solveSpatialShell(s, { steps: 4 });
const response = spatialShellResponse(s);
const gripForce = s.reaction[6 * 10 + 2]! + s.reaction[6 * 11 + 2]!;
console.log(gripForce, response.dissipated);
for (const face of response.interfaces)
  console.log(face.lower, face.upper, face.points.map((p) => p.damage));
```

The [complete driver](../../examples/peel.ts) increases lift by 5 mm per equilibrium increment and reports every fourth increment. The calculation uses displacement control to follow the descending force curve.

| Lift | Grip force | Dissipation | Damage distribution |
| ---: | ---: | ---: | --- |
| 20 mm | 7.9126 N | 0.02576 J | First panel softens, damage starts in the second |
| 80 mm | 3.0021 N | 0.31228 J | First fully detached, second almost detached, third partly damaged, fourth intact |
| 160 mm | 0 N | 0.50000 J | All four detached |

The total fracture work is 0.2 m² × 2.5 J/m². These are numerical results for the illustrative mesh. Estimate mesh and load increment sensitivity before using a peak force or a critical opening from a peel simulation.

## Defining the interfaces

Use `options.interfaces` with `createSpatialShell` or version 1 JSON or YAML `spatial-shell` scenarios. One entry in the example is

```yaml
interfaces:
  - lower: 0
    upper: 4
    normalStiffness: 10000
    shearStiffness: 2500
    strength: 100
    fractureEnergy: 2.5
```

- `lower` and `upper` are zero-based element indices. Pair the positive-normal face of the lower element with the negative-normal face of the upper one. The first, second, third and fourth corners must correspond in that order. Use the same normal direction and separate node sets. For parallel panels of thicknesses h₁ and h₂, position the upper midsurface (h₁ + h₂)/2 above the lower midsurface along that normal. The undeformed faces then coincide. On [curved panels](SPATIAL_SHELLS.md#curved-reference-panels) supply matching directions for each corner pair and offset each upper node along that pair’s unit reference director. The interface weights use the area of the shared offset face, which can differ from either midsurface area.
- A panel can have a connection on each side. Each side accepts one matching element. Model potential crack paths by splitting a layup into as many sublaminates as needed. Adjacent panels within each sublaminate can share nodes. All plies within a single `layers` entry remain perfectly bonded.
- `normalStiffness` and `shearStiffness` are positive traction gradients in Pa/m. `strength` is positive peak tension in Pa. `fractureEnergy` is positive work in J/m². The tensile failure opening must exceed the onset opening.
- Optional `initialDamage` in [0, 1] initializes the fraction of lost tensile and shear stiffness, uniformly on that interface. A value of 1 represents a precrack with closure resistance. Its fracture energy is included in cumulative dissipation from the start. Subtract the initial reading to measure work in the current loading history.

## Kinematics and constitutive law

At each two-by-two Gauss point interpolate both midsurface positions x and both rotated directors d. For lower and upper half-thicknesses b₁ and b₂, the upper face displacement relative to the lower one is

```text
g = (x₂ − b₂ d₂) − (x₁ + b₁ d₁)
n = (d₁ + d₂) / |d₁ + d₂|
w = n · g                       signed opening
s = g − w n                     tangential slip
```

Both face offsets and the current mean normal vary with the nodal rotations. Their derivatives contribute moments. A superposed rigid motion rotates the assembled actions with the panels and preserves the energy.

For normal and shear stiffnesses Kₙ and Kₛ, peak strength T and fracture energy G, use a weighted effective opening e. Angle brackets with plus and minus subscripts denote the positive and negative parts, retaining the sign.

```text
e² = ⟨w⟩₊² + (Kₛ/Kₙ) |s|²
a = T/Kₙ                       onset
b = 2 G/T                      failure
κ = max(previous κ, e)
d = 0                          for κ ≤ a
d = b (1 − a/κ) / (b − a)      for a < κ < b
d = 1                          for κ ≥ b
traction = Kₙ [⟨w⟩₋ + (1 − d) ⟨w⟩₊] n + (1 − d) Kₛ s
stored = Kₙ [(1 − d) e² + ⟨w⟩₋²] / 2
dissipated = G clamp((κ − a)/(b − a), 0, 1)
```

The two energy densities are per reference area. Compression alone leaves the history unchanged. Slip can still cause damage in compression. The pure shear peak is T √(Kₛ/Kₙ). This model has a common fracture energy for every mode mix and one irreversible scalar damage per integration point.

The solver differentiates the stored energy plus dissipation along the trial path. The active softening tangent includes the derivative of damage. At a previously reached maximum the unloading branch supplies the initial tangent. The solver updates the private peak history after each converged substep. A failed call to `solveSpatialShell` or `stepSpatialShell` leaves all accepted history, pose, velocity, reactions, load history and time unchanged.

## Inspecting results

`spatialShellResponse(s, displacement, rotation)` evaluates a trial without advancing history. Omit the two pose arrays to query the current state. The total `elastic` includes recoverable interface energy. The total `dissipated` reports irreversible interface work in J. It excludes physical damping and numerical losses from backward Euler integration. `internal` and `tangent` contain the full force, moment and derivative contributions of the interfaces.

Each `interfaces` entry reports `lower`, `upper`, `elastic`, `dissipated` and four `points` in panel corner order. The coordinates are the corner signs scaled by 1/√3. Each point gives its reference `area` weight, world `normal`, vector `gap` and `slip` in m, signed `opening` in m, `peak` effective opening in m, `damage`, world `traction` in Pa and `elastic` and `dissipated` densities in J/m². Positive normal traction contributes to the upper internal force. The physical adhesive force on that side has opposite sign.

`s.separationHistory[4 * i + j]` stores the accepted peak at point j of interface i. Treat that array as solver state. Scenario serialization writes construction options and initial damage. It does not checkpoint the evolving pose or damage field.

## Verification

Run `cd functions && bun test tests/cohesive.test.ts`. The tests differentiate the incremental work and all 48 physical force and moment components of a moving pair in opening and closure, check rigid rotation, and exercise unloading, rollback and a nonuniform peel front.

**Traction and fracture energy.** For the example adhesive the pure opening law reaches 100 Pa at 10 mm and zero at 50 mm. Pure slip reaches 50 Pa at 20 mm and zero at 100 mm. Each triangular envelope integrates to 2.5 J/m². The tests integrate reaction work along loading, unloading and reloading paths. At 24 mm opening with 36 mm slip, e is 30 mm. Damage is 5/6 and the tractions are 40 Pa normal and 15 Pa tangential. Over 0.2 m² this gives 0.15 J stored and 0.25 J dissipated.

**Independent transient check.** Two free panels of equal mass m = 0.02 kg receive equal and opposite steps of force F along their normals. Their openings are uniform by symmetry, with upper displacement x and lower displacement −x. The test solves the following scalar equation by bisection at each 1 ms step, using the piecewise linear force law directly.

```text
m ((xᵢ − xᵢ₋₁)/h − vᵢ₋₁)/h + 0.2 tractionₙ(2 xᵢ) = F
```

After 20 steps the tests compare the full shell solution with the scalar displacement, velocity, peak and dissipation. At 14 and 15 N the peak openings were 10.984 and 13.316 mm, followed by unloading. At 16 N the gap reached 63.995 mm and the bond failed completely. These transitions depend on the time step and the implicit integrator.

**Project Chrono 10.0.0.** A separate PyChrono run checked the uniform translation mode at three fixed secant stiffnesses. The available binding exposed spherical bushings between shell nodes. No damage evolution was assigned to the Chrono bushings.

Use a 1 m × 0.2 m panel on each side, at Z = 0 and 0.1 m, with free nodes and identity initial rotations. Build each `ChElementShellReissner4` with four counterclockwise `ChNodeFEAxyzrot` nodes, one 0.1 m layer at zero angle and `ChMaterialShellReissnerIsothropic(1,60000,0,5/6,0.1)`. Use zero gravity and `ChSystemSMC`, one thread, `ChSolverSparseQR` and `ChTimestepperEulerImplicit` with 60 iterations, absolute tolerance 1e−12 and relative tolerance 1e−10.

Place four `ChLoadNodeXYZRotNodeXYZRotBushingSpherical` connections in a `ChLoadContainer`. Join corresponding nodes at the intermediate Z = 0.05 m, with zero damping and stiffness vector `0.05 (1 − d) [2500, 2500, 10000]` N/m per connection. The factor 0.05 m² is one quarter of the bonded area. Apply +0.5 N per upper node and −0.5 N per lower node. Run ten 1 ms steps from rest. In PhysJS use one interface with the example law and `initialDamage` equal to d. The applied force stays below the threshold for further softening.

| Initial damage | Chrono upper Z displacement | PhysJS upper Z displacement | Chrono upper Z velocity | PhysJS upper Z velocity |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 0.597575 mm | 0.597575 mm | −0.07855632 m/s | −0.07855632 m/s |
| 0.5 | 1.618994 mm | 1.618994 mm | 0.01546029 m/s | 0.01546029 m/s |
| 1 | 5.500000 mm | 5.500000 mm | 1.00000000 m/s | 1.00000000 m/s |

In this uniform mode a corner bushing carries exactly one quarter of the resultant. The comparison covers inertia and fixed stiffness load transfer. Nonuniform separation and damage growth require the separate checks above.

## Limits

By default interfaces act only between the specified pairs of matching reference points. For [point-by-point release with friction](SHELL_SLIDING.md), specify the contact surfaces. Compression uses a penalty and can allow some penetration. For automatic recontact across nonincident panels after full release, use [shell self-contact](SHELL_CONTACT.md) with optional [friction and damping](SHELL_FRICTION.md). Fatigue, healing and mode-dependent toughness are outside the model. Bonded points reject opposed directors with a vanishing mean. A fully released panel can have free rigid modes, making a static equilibrium singular. Use suitable restraints or transient integration. Load-controlled softening can pass a limit point. Smaller increments and displacement control help resolve the path, though the static solver cannot trace every snap-back branch.
