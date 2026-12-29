# Finite-strain solids, three-dimensional beams and flat shells

These models use SI units and the version 1 [continuum file format](CONTINUUM.md). Solid and frame clocks advance only during time integration. Shells support static loading. External loads remain constant until you change the load buffer. The dense systems are intended for small meshes.

## Finite-strain solids

The [compression example](../../examples/solid.yaml) pushes the free vertex of a tetrahedron toward its fixed face. The first undamped Newton trial would invert the element.

```ts
import { readFileSync } from 'node:fs';
import { loadContinuum, solveSolid, solidResponse, stepSolid } from '@danielsimonjr/physjs';

const s = loadContinuum(readFileSync('examples/solid.yaml', 'utf8'), 'yaml');
if (s.type !== 'solid') throw Error('Expected a solid');
const report = solveSolid(s);
console.log(report.residual, report.backtracks, s.reaction[0]); // about 1500 N at the support
const e = solidResponse(s).elements[0];
if (e?.type === 'tetra') console.log(e.jacobian, e.stress[0][0]);
s.load.fill(0);
stepSolid(s, 0.001, { steps: 4 });
```

`createSolid` takes the same reference nodes, trusses, tetrahedra, point masses, loads, gravity and damping as `createStructure`. A mesh may mix trusses and tetrahedra. The optional `material` selects the common tetrahedral energy law. Young's modulus and Poisson's ratio determine each element's Lamé coefficients λ and μ. The reference volume, mass and four shape gradients stay fixed while the deformation gradient F = I + Σ uₐ ⊗ ∇Nₐ changes with displacement. J = det F is the local volume ratio.

- `neo-hookean` is the default. Its energy per reference volume is μ (F ∶ F − 3) / 2 − μ log J + λ (log J)² / 2.
- `stvk` uses Saint Venant–Kirchhoff elasticity with Green strain E = (FᵀF − I) / 2 and energy μ E ∶ E + λ tr(E)² / 2. This law is objective under finite rotations but can soften unrealistically in compression.
- Trusses use current length l, reference length L, reference area A and axial strain (l − L) / L. Tension is Young's modulus times A times axial strain. Changes in direction contribute to the tangent.

`solidResponse(s, displacement)` evaluates stored energy in joules, its nodal gradient in N, its analytic tangent in N/m, and element results without advancing time. The optional trial vector defaults to the current displacement. Tetrahedral `piola` is the first Piola–Kirchhoff stress P per reference area. The true stress `stress` is P Fᵀ / J. Both use Pa.

`solveSolid` solves equilibrium on free axes using pivoted LU and a backtracking Newton iteration. `steps` ramps all applied loads, including gravity, in equal fractions from zero to full load. Fixed components hold their current displacement throughout, so you can impose a support offset before solving. Static convergence clears velocities. `stepSolid(s, dt)` uses backward Euler with lumped masses and mass-proportional damping. In dynamics `steps` divides dt into equal time intervals under full load.

Each increment stops once the free force residual norm falls below `absoluteTolerance` in N plus `relativeTolerance` times its initial norm. Both default to 1e−9. The default limit is 30 Newton corrections per increment. A report gives total accepted corrections, rejected trial steps and the final residual norm. Inverted tetrahedra and collapsed elements are inadmissible. Failure leaves the input state unchanged. Retry with smaller load increments or time steps and check supports. Load control may fail at buckling or a limit point. Linear tetrahedra can lock close to incompressibility. These elastic elements lack plasticity and self-contact.

`solidModes(s)` solves the undamped eigenproblem at the current configuration, including geometric stiffness. First equilibrate the mesh to study small vibrations under prestress. Negative eigenvalues beyond roundoff indicate instability and cause a range error.

## Three-dimensional frames

The [cantilever example](../../examples/frame.json) has a 2 m span, a fully clamped root and a −300 N tip force. Its tip displacement is −4 mm and its support moment is +600 N m.

```ts
import { readFileSync } from 'node:fs';
import { loadContinuum, solveFrame, frameModes, frameForces, stepFrame } from '@danielsimonjr/physjs';

const frame = loadContinuum(readFileSync('examples/frame.json', 'utf8'));
if (frame.type !== 'frame') throw Error('Expected a frame');
solveFrame(frame);
console.log(frame.displacement[7], frameForces(frame)[0][5]);
console.log(frameModes(frame)[0]?.frequency); // Hz
frame.load.fill(0);
stepFrame(frame, 0.001);
```

`createFrame` accepts up to 256 nodes. Each node has an xyz reference position. Its six entries in `displacement`, `velocity`, `fixed`, `load` and `reaction` use world translations x, y, z followed by rotations about x, y, z. Use radians, N and N m. Nodes can carry point `mass` and three principal moments of `inertia` about the world axes.

Each member's two node indices define local +X. The component of `up` perpendicular to X defines local +Y. Local +Z completes the right-handed frame. Supply `young` and `shear` in Pa, `density` in kg/m³, `area` in m² and section properties `iy`, `iz`, `torsion` in m⁴. The first two moments control bending about local Y and Z. The Saint-Venant torsion constant controls twist. The polar area moment for torsional inertia is iy + iz.

The Euler–Bernoulli member interpolates axial motion and twist linearly and bending with cubic Hermite functions. Its consistent mass also distributes optional gravity as equivalent nodal forces and moments. `frameForces` returns one vector of two local six-component end actions per element, including the self-weight correction and excluding inertia. `frameModes` solves the generalized symmetric eigenproblem and returns mass-normalized shapes and frequencies in Hz. `frameEnergy` returns kinetic and elastic energy in joules.

`stepFrame` defaults to implicit midpoint. For a linear unforced system without damping, midpoint preserves quadratic energy up to roundoff. Pass `'backward-euler'` for numerical damping. The optional frame `damping` is mass-proportional in s⁻¹. Reactions correspond to the midpoint or end of the step respectively. Use slender members and small rotations. Transverse shear deformation, section warping and geometric stiffening are outside this formulation.

## Flat quadrilateral shells

The [bending example](../../examples/shell.yaml) applies a total moment of 1 N m to a clamped strip 2 m long, 1 m wide and 10 mm thick. The Poisson ratio is zero. The analytical curvature is 0.01 m⁻¹ and the tip deflects −20 mm.

```ts
import { readFileSync } from 'node:fs';
import { loadContinuum, solveShell, shellResponse } from '@danielsimonjr/physjs';

const strip = loadContinuum(readFileSync('examples/shell.yaml', 'utf8'), 'yaml');
if (strip.type !== 'shell') throw Error('Expected a shell');
solveShell(strip);
console.log(strip.displacement[8], shellResponse(strip)[0]?.curvature);
```

`createShell` takes up to 256 nodes with the same six-component `fixed` and `load` layout as frames. Each element connects four coplanar nodes in convex perimeter order. Local X follows the first edge. The cross product of that edge with the vector from the first to the fourth node defines local +Z. Local +Y completes the right-handed basis. Use consistent winding across adjacent facets. Each element supplies `thickness` in m, `young` in Pa, `poisson` and `density` in kg/m³. Optional `pressure` acts along local +Z in Pa. Optional global `gravity` adds self-weight. Both distributed loads are integrated over the reference area.

`solveShell` holds fixed components at their current displacements and solves for free components and support reactions. `shellResponse(shell, r, s)` returns one result per facet. Natural coordinates range from −1 to 1 and default to the center. In-plane strain and force per length, curvature and bending moment per length use local xx, yy, xy order with engineering shear and twist. The transverse shear vectors use xz, yz order.

The element combines bilinear plane-stress membrane kinematics with the [Bathe–Dvorkin MITC4 interpolation](https://doi.org/10.1002/nme.1620210213) for a shear-flexible plate. Transverse shear uses edge-midpoint tying to reduce locking in thin plates. Integration uses four Gauss points and a shear correction factor of 5/6. A small penalty of 10⁻⁵ G t ties rotation about the normal to the membrane spin. Drilling stiffness is numerical stabilization. Use physical supports to remove rigid motions. This linear static model assumes small rotations, flat facets and homogeneous isotropic sections. It excludes curved interpolation, layer stacks, geometric buckling and shell dynamics.

## Verification

Run `cd functions && bun test tests/solid.test.ts tests/frame.test.ts tests/shell.test.ts`. The tests compare finite differences of stored energy and internal forces against both analytic tangents, verify zero stress under rigid rotation and enforce finite extension and support balance. Time refinement checks an axial oscillator. A cantilever checks extension, both bending planes, torsion and distributed self-weight. Mesh refinement checks convergence to the first bending frequency 1.875104…² √(EI / ρA) / (2π L²).

The prestressed bar test checks the transverse frequency against its tension and current length. Shell tests check constant membrane strain, thin-strip pure bending, a rigid rotation of a skew facet and mesh convergence to a cantilever deflection that includes transverse shear.
