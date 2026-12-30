# Spherical contact on ANCF shells

Use `sphereContact» on an [ANCF shell](ANCF_SHELLS.md) to press a tool into a panel or compute how a moving sphere and a deforming sheet exchange momentum. Both `ancf-shell» and `sparse-ancf-shell» solve the sphere and shell coordinates in the same Newton system. The feature is optional.

## Oblique impact

Build PhysJS and run `bun examples/ancf-shell-impact.ts». The four corners of the cantilever lie in a plane. The material surface arches 50 mm above it. A 230 g sphere approaches the arch at (0.30, 0, −1.10) m/s. Over twenty 0.5 ms steps the peak normal force is 37.58 N and the maximum penetration is 4.577 mm. At 10 ms the sphere spins at 2.559 rad/s about Y.

For a flat strip, insert this field under `options» in the single-panel YAML example in the shell guide. The same fields work in version 1 JSON and in the TypeScript `AncfShellOptions» object.

```yaml
sphereContact:
  normalStiffness: 8000
  normalDamping: 6
  shearDamping: 4
  friction: 0.3
  spheres:
    - center: [0.41, 0.25, 0.059]
      radius: 0.025
      mass: 0.23
      velocity: [0.3, 0, -1.1]
```

After loading a sparse shell, sample the contact forces at each accepted time step.

```ts
import {
  stepSparseAncfShell,
  sparseAncfShellContactResponse,
  ancfShellResultant,
  type SparseAncfShell,
} from '@danielsimonjr/physjs';

function sample(shell: SparseAncfShell, dt: number) {
  stepSparseAncfShell(shell, dt);
  const report = sparseAncfShellContactResponse(shell, shell.displacement, dt);
  for (const hit of report.points) {
    console.log(hit.sphere, hit.element, hit.point, hit.force, hit.torque);
  }
  return {
    supports: ancfShellResultant(shell),
    contactBalance: ancfShellResultant(shell, report.load),
    powerLost: report.frictionPower + report.dampingPower,
  };
}
```

The dense equivalents are `stepAncfShell» and `ancfShellContactResponse». For static equilibrium use `solveAncfShell» or `solveSparseAncfShell» and omit `dt» when querying contact. `ancfShellResponse» and `ancfShellLoadResponse» continue to report the material resistance and distributed fields separately.

## Restraints, forces and inertia

Supply a positive `radius» in metres and a three-component `center» for each sphere. Optional `elements» restricts it to a list of distinct zero-based panel indices. All panels participate by default.

- Omit `mass» for a fully prescribed tool. To advance a tool, change the target `shell.prescribed» before stepping. Initial velocity alone does not advance a restraint.
- A positive `mass» in kg gives a solid sphere with isotropic moment of inertia 2mR²/5. `velocity» and `angularVelocity» set initial world rates in m/s and rad/s. The model's gravity and mass-proportional damping also act on the spheres. `totalMass» includes them.
- `fixed» has six booleans. The first three restrain X, Y and Z. The last three restrain the corresponding spatial spin components. `prescribed» uses target increments from rest, and `load» uses forces followed by torques. The default with mass is fully free. A static solve needs constraints on otherwise free motions. For normal indentation of a fixed horizontal plate, start in contact, set `fixed: [true, true, false, true, true, true]» and apply a negative Z load.
- `shell.sphereContact!.spheres[i]!.dof» gives the first index for sphere i in `rest», `displacement», `velocity», `reaction», `load» and `prescribed». The first sphere starts at `12 * shell.shellNodes». Add the first three displacements to the rest center for the current position. The last three coordinates accumulate world spin over time. Use the corresponding rates for angular velocity. Integrated spin components do not specify a finite rotation matrix.

## Surface geometry and proximity

`closestAncfShell(shell, point, elements?)» returns the nearest `element», local `xi» and `eta» in [−1, 1], world `position» and unsigned `distance» to the selected surface before adding thickness. It works without probes. A probe uses the maximum positive depth, computed as the sphere radius plus the local `surfaceRadius» minus this distance. Each probe contributes one contact, including at a shared edge. Both sides can make contact.

The default `surface: 'hermite'» uses all material surface gradients. `zeta» selects a depth from −1 to +1 across the physical stack and defaults to its middle, including `midsurfaceOffset». The default `surfaceRadius» is half of each panel's reference thickness, giving a rounded envelope. To touch the actual deformed upper material face, select `zeta: 1» and `surfaceRadius: 0». A chosen face is still two-sided.

For Hermite geometry, the solver converts each patch into a bicubic Bézier net, finds stationary distances on the cubic edges and bounds the squared distance over interior subdomains with degree-six Bernstein coefficients in both directions. Newton refinement locates regular interior minima. Failed subdivision or a singular active projection rejects the trial. A regular nearest point can move along a face or an edge. The tangent differentiates the stationarity equations restricted to that feature.

`surface: 'triangles'» uses the four nodal positions and the B–D diagonal used by Chrono 10. The geometric projection ignores material gradients and stack offsets and requires `zeta: 0». Gradients still participate in transmitting a frictional couple. Neither mode sums the forces of several simultaneous contacts on a single sphere.

## Contact law and diagnostics

For penetration d, let f = 1 for `law: 'hooke'» (default) or √d for `'hertz'». The elastic force is f k d with `normalStiffness» k in N/m or N/m³ᐟ² respectively. In a transient, project the relative velocity at the common point onto the normal from the shell toward the sphere. For that separating speed v the normal force is max(0, f (k d − c max(v, −d/dt))), where c is `normalDamping». This limits damping during entry and prevents tensile contact.

Use `friction» together with positive `shearDamping», `shearStiffness» or both. The force opposing slip has magnitude f (`shearDamping» + dt `shearStiffness») times slip speed, capped by `friction» times normal force. `shearStiffness» is a one-step law without stored tangential displacement. Static solves use only normal elasticity. `stepAdaptive» uses backward Euler and requires zero one-step shear stiffness. Use shear damping for time refinement.

The force acts at `point» on the sphere radius. The shell receives the opposite force at its surface projection `position» plus the equivalent `shellMoment». This couple acts against half the curl of the shell velocity using the full spatial gradients. Sphere spin and that local shell spin both enter the relative velocity. `force» and `torque» are the force on the sphere and its moment about the center. `normalForce», `slipSpeed», `sliding», `depth» and `normal» describe the active law.

The report includes the combined external `load», contact potential `pressureEnergy» in J, `dampingPower» and `frictionPower» dissipated in W, and a dense or CSR `tangent». Supplying `dt» activates rate terms. The optional fourth argument supplies a trial velocity. The tangent differentiates the external load on the current branch with δv = δu/dt. It can be nonsymmetric. Contact activation, equal-depth ties and the friction cap can change branches. Modal analysis omits contact stiffness, so remove or restrain free probes for structural modes.

## Sweep checks and limits

The solver bounds the linear motion of all patch controls relative to the sphere from the prior accepted configuration. It rejects an unresolved crossing even when both endpoints are clear. `maxPenetrationFraction» limits depth relative to the combined radius and defaults to 0.9. Failed solves leave the committed state intact. Reduce the step or raise the stiffness if a deep or unresolved impact is rejected. The swept check is a safeguard against missed crossings. Forces use the accepted endpoint, with no direct time-of-impact impulse. Refine the time step to resolve the duration of an impact.

These probes belong to the continuum system. They do not collide with one another or with rigid bodies in a separate `World». This model omits shell self-contact, contact patches with distributed pressure, rolling resistance and persistent static friction.

## Project Chrono 10.0.0 comparison

An isolated C++17 client used `ChElementShellANCF_3443» with continuous integration, `ChContactSurfaceMesh::AddFacesFromBoundary» with 25 mm swept radius, Bullet and `ChSystemSMC». A 1 m square panel had one 50 mm ply with density 40 kg/m³, E = 60 kPa and ν = 0.2. The solid sphere had mass 0.25 kg and radius 25 mm. Hooke stiffness was 5 kN/m. Gravity and damping were zero. A second native run reproduced all 864 rows exactly.

The 432 single-step cases varied the corner winding, plate geometry, velocity in X (0, 0.4, 4 m/s), six lateral positions and four heights, including approaches on both sides, edges and a corner. The sliding probes used one-step stiffness 7.5 kN/m, friction 0.22 and dt = 0.5 ms. Sphere torque was recovered from the first spin increment and the known inertia. Native geometry was identical for flat and bowed z = 0.2x(1−x) panels. It used two triangles also for the saddle z = 0.16xy.

| Chrono local control | Rows | Largest absolute component difference with `triangles» |
| --- | ---: | ---: |
| Clear | 162 | 0 |
| One active triangle | 216 | 5.29 × 10⁻⁵ N and 3.64 × 10⁻⁶ N m |
| Two active triangles on the diagonal | 54 | 40.001 N and 0.221 N m |

Chrono reports two contacts along the shared diagonal in those 54 rows. PhysJS resolves one. Switching to Hermite curvature changes the gap and can even reverse which side the sphere touches. The penetration guard rejected 18 bowed and 6 saddle poses in the same set. The peak accepted force differences against the triangle reference were 290.001 N and 189.170 N respectively. In an independent check, a probe 44 mm along the normal of the bow at (0.37, 0.65) m produces exactly 30 N with the curved model. The corner triangles give zero there.

For the transient comparison the sphere began at (0.72, 0.38, 0.051) m with velocity (0, 0, −1) m/s over the flat panel. The three support cases used a free panel, 10⁸ kg added to all four corner translations, or that mass added at the two X = 0 corners. The gradients stayed free. Each trajectory supplied 48 samples at 0.5 ms intervals. The table gives maximum absolute component differences across the three trajectories at each step size.

| Step | Sphere position | Sphere velocity | Corner position | Contact force |
| ---: | ---: | ---: | ---: | ---: |
| 0.500 ms | 0.432 mm | 0.1051 m/s | 1.206 mm | 3.633 N |
| 0.250 ms | 0.222 mm | 0.0541 m/s | 0.713 mm | 1.877 N |
| 0.125 ms | 0.113 mm | 0.0274 m/s | 0.384 mm | 1.382 N |

Chrono used linearized implicit Euler, sparse LU and `SetContactStiff(false)». PhysJS used fully coupled backward Euler, `formulation: 'chrono-10'» and triangle geometry. The reported native force and converged endpoint force occur at different stages of the step. Peak trajectory differences fell at each refinement for all three supports. Individual end samples sometimes differed more at a smaller step.

Run `cd functions && bun test tests/ancf-shell-contact*.test.ts» for the native regression subset and independent checks of the curved witness, energy, support forces, momentum balance, oblique slip, active-feature derivatives, adaptive contact oscillator, filtering and rollback.
