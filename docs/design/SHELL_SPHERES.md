# Contact between rigid bodies and flexible shells

A small indenter can strike the middle of a large panel and miss every integration station. Add `sphereContact` to a [spatial shell](SPATIAL_SHELLS.md) to test a sphere against the entire moving panel, including free edges, corners and the back face. The solver can integrate a sphere in the same nonlinear system as the shell or transfer contact forces and moments to rigid bodies in a 3D PhysJS world.

Add [a capsule half-axis](SHELL_CAPSULES.md) for a finite cylindrical section, rounded caps and rotation-aware sweeps.

## Try a sphere striking a cantilever

Run `bun run build` and `bun examples/shell-sphere.ts`. The [example](../../examples/shell-sphere.ts) loads a [one-panel strip](../../examples/shell-sphere.yaml) clamped along x = 0. A 250 g sphere starts 1 mm above the top face and moves along −z at 1 m/s. The force pushes the shell downward and the sphere upward. There is no gravity. These results use the sparse shell solver and a rigid body in a World with 0.5 ms steps.

| Time (ms) | Sphere z (mm) | Vertical velocity (m/s) | Upward force (N) | Corner z at (1,0) (mm) |
| ---: | ---: | ---: | ---: | ---: |
| 5 | 46.288 | −0.82958 | 18.274 | −0.089 |
| 10 | 43.485 | −0.30713 | 30.125 | −0.770 |
| 15 | 43.572 | 0.26366 | 24.684 | −2.344 |
| 30 | 51.637 | 0.57589 | 0 | −9.483 |

## Choose the moving body

### A sphere inside the finite-element model

Use a dedicated node for each sphere. In the example YAML, replace the fifth node with the unrestrained 250 g node shown below. Keep the rest of the contact configuration. The node must be distinct from every panel corner. Both dense and sparse version 1 JSON and YAML scenarios accept these fields.

```yaml
# Last entry in options.nodes
- position: [0.72, 0.38, 0.051]
  mass: 0.25
```

```yaml
# Under options
sphereContact:
  normalStiffness: 5000
  surface: triangles
  spheres:
    - node: 4
      radius: 0.025
```

A sphere node carries its own translation and spin. Its default isotropic inertia is 2mR²/5 in kg m². Override it with a positive scalar `inertia`. Use ordinary spatial nodal loads, restraints and prescribed motion. Set `shell.velocity[6 * 4 + 2] = -1` for the same impact and call `stepSparseSpatialShell(shell, 0.0005)` 60 times. For static indentation, remove free rigid modes and start the indenter in contact. For example, a vertically guided indenter starting with 1 mm overlap and carrying 10 N against a fixed panel at 5000 N/m settles at 2 mm overlap with 0.01 J stored. A fully prescribed node can omit both mass and inertia.

Use `solveSpatialShell`, `stepSpatialShell` or their sparse variants. `stepAdaptive` uses backward Euler, can retry a rejected sweep and tracks changes in stored and lost contact energy when friction or damping is present. A tangential spring with one-step memory needs fixed increments. Use elastic memory for adaptive sliding.

### Spherical probes on World bodies

Use a massless node with all six `fixed` flags true, as in the example YAML. The rigid body supplies mass and inertia. Position the probe center in the initial world frame. Create a binding once and step the two systems together.

```ts
const coupling = createShellCoupling(world, shell, [{ body, node: 4 }]);
const report = stepCoupledShell(coupling, 0.0005);
const { force, torque } = report.loads[0]!;
```

- Bind each node at most once. Several probes can belong to one body. The binding captures the probe's current offset and orientation in the authored body frame. Contact loads are summed by body. Torques are about the current center of mass and include frictional couples. The report includes reactions on static and kinematic bodies. A disabled body's probes produce zero matched load. Removing a bound body invalidates the binding.
- Each call advances both models by one interval. Avoid a second `step` on that interval. Ordinary world colliders and constraints continue to interact within the rigid system. Only the declared probes see the shell. Probe radii and exclusions are explicit and independent of the body's colliders, collision masks and materials. For sphere-to-sphere collision, give the rigid bodies their own world colliders. The shell model alone handles sphere-to-panel forces.
- Each iteration starts from private copies of the incoming states. The current load estimate drives one world step. End poses prescribe the probes for a backward Euler shell step. The new contact resultants update the estimate for the next pass. A converged pair commits once. A failed sweep, nonlinear solve, stale handle or exhausted iteration budget leaves both systems unchanged, including pending rigid loads, targets and shell histories.
- The third argument to `stepCoupledShell` sets `maxIterations` (24), `relaxation` (1, in (0,1]), `relativeTolerance` (10⁻⁷), `forceTolerance` (10⁻⁷ N), `torqueTolerance` (10⁻⁸ N m) and optional `newton` controls for the inner shell solve. The latter accept `linear` on sparse models. Each dynamic body's new and applied force vectors must differ in norm by at most the absolute tolerance plus the relative tolerance times the larger vector norm. Torques have the same test. Read `iterations`, `forceResidual` and `torqueResidual` for the pass count and maximum absolute mismatches.
- Stiff contacts on light bodies can defeat this fixed-point iteration. Reduce the time step or use smaller relaxation. The coupled call uses a fixed increment. It copies the complete world and shell per iteration, so prefer the single-system sphere for isolated impact studies. The world snapshot alone omits the shell and bindings. Store both systems and the original binding offsets to continue a run.

## Geometry and constitutive law

The default `surface: bilinear` minimizes the distance from the sphere center to the current four-corner midsurface using the [full panel search](SHELL_CONTACT.md). Use `surface: triangles` to split the panel into corners (0,1,3) and (2,3,1) in zero-based local order. This changes the contact geometry and force interpolation, leaving the structural element unchanged. The second option projects onto both triangle interiors and all edges including the common diagonal. A panel contributes one closest point. A seam retains the deepest eligible panel and suppresses other hits sharing its nodes. Distinct sheets can each contribute. Add `exclude: [0, 2]` to an individual sphere to omit those zero-based panel indices.

Let h be sphere radius plus half the shell thickness and d the closest distance. The gap is d − h. With indentation δ = max(0, h − d), the default force magnitude is Kδ, with stored energy Kδ²/2. There is no area multiplier. The normal points from the nearest midsurface point to the sphere center. The panel receives the opposite force distributed with the closest-point weights. The smooth-branch tangent includes motion of the nearest point. The tangent can jump on changes of feature, panel, stick or slip.

The [friction and damping laws](SHELL_FRICTION.md) apply here with coefficients per sphere. Hooke normal and tangential stiffnesses are in N/m, damping in N s/m. With `law: hertz`, the normal coefficients and one-step shear coefficients multiply √δ and use N/m³ᐟ² and N s/m³ᐟ². The elastic-memory shear spring remains in N/m. For example, `friction: 0.25` and `shearStiffness: 1000` reach sliding at 2.5 mm of tangential displacement when the normal load is 10 N. Both spin and normal offset contribute to the frictional torque balance. Shear history can follow the probe across a seam into a panel sharing a node.

Read `shell.lastSphereContact` for accepted `points`, `candidates`, `elastic`, `frictionDissipation` and `dampingDissipation`. A point reports `sphere` (list index), `node`, `center`, `target` (panel index), `targetPoint`, `coordinates`, `feature`, `targetWeights`, `gap`, `normal`, `normalForce`, total `force` on the sphere and optional `shear`. Use `spatialShellResponse(...).sphereContact` or its sparse equivalent for a trial at a supplied configuration. A standalone query has no World state and evaluates the configured probes even if their bodies are disabled.

The sweep checks straight paths between accepted center and corner positions. It bounds the closest distance over the entire moving panel and rejects excessive penetration or a hidden crossing between clear endpoints. `maxPenetrationFraction` defaults to 0.9 of h. See [sweep limits](SHELL_CONTACT.md#swept-motion) for tolerances. A sweep rejection requests smaller increments. It does not calculate a time of impact. Curved trajectories of probes on spinning bodies require sufficiently short steps to resolve the arc. Keep rotation increments below π. A chord can miss a strike along an arc. Thickness is a constant spherical offset, and the penalty has a finite overlap. Closest-point contact does not integrate a finite pressure footprint or resolve clamped material between overlapping probes. Multiple probes add forces independently.

## Independent checks

[The analytical tests](../../functions/tests/shell-sphere.test.ts) compare all 900 tangent entries of a moving, frictional, damped panel with central differences for each contact surface. They check force and moment balance, load-controlled indentation, edge transfer, lateral crossing and a 5 m/s impact through a panel in a single attempted step. [Coupling tests](../../functions/tests/shell-coupling.test.ts) check the closed-form backward Euler force 10/(1 + KΔt²/m) for an initially compressed supported plate. The maximum displacement difference against a single-system calculation over 30 steps on a bending strip was 3.0 × 10⁻¹² m.

### Project Chrono 10.0.0

The [reference tests](../../functions/tests/shell-sphere-chrono.test.ts) read [138 native samples](../../functions/tests/fixtures/chrono-shell-sphere.csv). A separate C++ client used ChSystemSMC, ChElementShellReissner4 and ChBodyEasySphere. The square spans 0 to 1 m in x and y at z = 0. The single isotropic layer has thickness 50 mm, density 40 kg/m³, E = 60 kPa, ν = 0.2, shear correction 5/6 and drilling factor 0.1. ChContactSurfaceMesh added the two boundary triangles with 25 mm sweep radius. The 250 g sphere has 25 mm radius. Use Bullet, zero envelope, suggested margin 0.1 mm, zero gravity, Hooke SMC with explicit K = 5000 N/m, zero damping and friction, SetContactStiff(false), EULER_IMPLICIT_LINEARIZED and SPARSE_LU.

An all-fixed native mesh crashed on impact in the reference installation. The captures use 10⁹ kg and 10⁹ kg m² of additional mass and isotropic inertia per supported corner. The largest recorded corner motion of the fully supported square was below 6 × 10⁻¹² m. PhysJS fixes the corresponding degrees of freedom.

For the first 48 runs, start at rest with both choices of triangle winding. Use (x,y) = (0.72,0.38), (0.5,0.5), (0.12,0.83), (−0.005,0.44), (−0.005,−0.005) and (−0.07,0.33) m, each with z = 52, 49, 42 and −42 mm. Compare the initial-force query against the native force after the first 0.5 ms step. The maximum component error across 42 single-hit or clear rows was below 4.68 × 10⁻⁵ N. Six active diagonal-center cases had two native contacts and double the single-hit force. At z = 42 mm that gives 80 N in Chrono and 40 N here. Dividing only those six native forces by the observed contact count also gives agreement within that tolerance.

The remaining 90 rows record impacts at (0.72,0.38,0.051) m with velocity (0,0,−1) m/s. Record 0.5, 1, 1.5 and 2.5 ms, then every 2.5 ms through 30 ms. Compare maximum absolute component differences for sphere position, velocity and both x = 1 corner positions over the 15 samples in each run.

| Supports | Contact surface | Step (ms) | Sphere position (mm) | Sphere velocity (m/s) | Corner position (mm) |
| --- | --- | ---: | ---: | ---: | ---: |
| All | Bilinear | 0.5 | 0.751 | 0.10509 | < 0.000001 |
| All | Bilinear | 0.25 | 0.377 | 0.05403 | < 0.000001 |
| All | Bilinear | 0.125 | 0.188 | 0.02739 | < 0.000001 |
| x = 0 | Bilinear | 0.5 | 0.470 | 0.04522 | 2.732 |
| x = 0 | Bilinear | 0.25 | 0.702 | 0.03150 | 2.789 |
| x = 0 | Bilinear | 0.125 | 0.915 | 0.05660 | 2.817 |
| x = 0 | Triangles | 0.5 | 0.941 | 0.10193 | 0.345 |
| x = 0 | Triangles | 0.25 | 0.510 | 0.05541 | 0.471 |
| x = 0 | Triangles | 0.125 | 0.290 | 0.03094 | 0.535 |

On fully supported panels the implicit penalty damps the rebound. With step refinement its final speed rises from 0.89552 to 0.97265 m/s, while the finest native run reaches 1.00003 m/s. On the flexible strip the bilinear interpolation assigns 0.4464 and 0.2736 of the initial force to the free corners. The triangular surface assigns 0.62 and 0.10, closer to the native contact mesh. At the finest step the two triangular corner deflections are −9.680 and −1.567 mm versus −9.145 and −1.622 mm in Chrono. The remaining corner error grows slightly under time refinement. These runs do not isolate differences in structural inertia, element formulation and integration. They establish a measured comparison on one element. They give no general error bound for a refined mesh or a frictional strike.
