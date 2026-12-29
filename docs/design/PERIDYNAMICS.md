# Bond-based peridynamics

The `peridynamics` scenario uses the three-dimensional prototype microelastic brittle model described by [Silling and Askari, Computers & Structures 83 (2005), 1526–1535](https://doi.org/10.1016/j.compstruc.2004.11.026). Nodes represent finite material volumes. Each pair with reference distance at most `horizon` forms one central-force bond. Neighborhoods stay fixed in reference space, so intact bonds continue to act after stretching beyond the horizon and broken bonds never heal.

## Run a tension test

The [two-point example](../../examples/fracture.yaml) illustrates the bond law in isolation. A unit force pulls against a fixed support. The bond survives the first 0.2 seconds and breaks before 0.4 seconds.

```ts
import { readFileSync } from 'node:fs';
import {
  loadContinuum, stepPeridynamics, peridynamicResponse, peridynamicTimeStep
} from '@danielsimonjr/physjs';

const s = loadContinuum(readFileSync('examples/fracture.yaml', 'utf8'), 'yaml');
if (s.type !== 'peridynamics') throw Error('Expected peridynamics');
console.log(peridynamicTimeStep(s));
stepPeridynamics(s, 0.2, 20);
console.log(s.reaction[0], s.damage[0]); // negative support force, zero damage
stepPeridynamics(s, 0.2, 20);
console.log(s.damage[0], peridynamicResponse(s).fractureWork); // 1 and the released energy in J
```

## Inputs and observables

`createPeridynamics` takes an array of `nodes`, each with a reference `position` in m, `volume` in m³, optional initial `velocity` in m/s, persistent `load` in N and three optional `fixed` booleans. Pin a region by fixing the relevant components of all its nodes. Pinned axes require zero initial velocity. Move a pinned component between steps by writing its current `position`. The three-component `reaction` buffer gives the support forces at the end of each step.

Supply `density` in kg/m³, `bulkModulus` K in Pa and `horizon` δ in m. Optional `gravity` in m/s² adds nodal weight to the persistent load at creation. It defaults to zero. Optional `damping` in s⁻¹ attenuates velocity exponentially. The [continuum codecs](CONTINUUM.md) serialize initial conditions, including optional `cracks` specified as pairs of zero-based node indices within the horizon.

For a bond with reference length L, current length l and point volumes Vᵢ and Vⱼ, the constant micromodulus is c = 18 K / (π δ⁴). Tension is c Vᵢ Vⱼ (l − L) / L. Forces on the two endpoints are equal, opposite and parallel to their current separation. The discrete bond stores half the tension times the change in length.

Specify `criticalStretch` directly or provide `fractureEnergy` Gc in J/m² for the continuum calibration s₀ = √(5 Gc / (9 K δ)). A bond breaks irreversibly when (l − L) / L exceeds s₀ in tension. Omit both inputs for elastic behavior. Initial cracks contribute to damage and have zero initial fracture work. Node `damage` is the lost fraction of original neighbor volume, with zero for isolated points. The `broken` buffer holds one flag per bond. `peridynamicResponse` returns current internal forces, kinetic and elastic energies and cumulative energy released by fracture. This query holds damage fixed. Only integration commits new failures.

## Accuracy and limits

`stepPeridynamics(s, dt, substeps)` uses velocity Verlet with damping split around the force updates. It samples fracture at the beginning and end of each substep. Energy released by a broken bond uses the sampled extension, so coarse stepping can overestimate fracture energy. A failed advance preserves the preceding kinematics, damage, fracture work and time.

`peridynamicTimeStep` estimates a linearized step from the largest ratio of incident intact stiffness to nodal mass. The bound includes a factor of 0.8 and returns infinity if all bonds are broken. Choose a smaller finite step to resolve forcing, prescribed motion and bond failure. Check time-step and spatial convergence separately.

This isotropic constant-influence model fixes Poisson's ratio at 1/4 in the 3D continuum limit. Each point contributes its whole volume within the horizon. Free surfaces truncate the neighborhood. The solver lacks partial-volume and surface corrections, plasticity, state-based interactions and post-fracture contact. Calibrate and refine the point spacing relative to the horizon for a physical specimen. The two-point fixture only tests one discrete bond.

Run `cd functions && bun test tests/peridynamics.test.ts` to check pair forces, exact rigid motion, quadratic oscillator convergence, conservation of linear and angular momentum, fracture calibration, volume-weighted damage, irreversibility and invalid-step recovery.
