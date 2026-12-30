# Spherical contact on ANCF shells

Use `sphereContact` on an [ANCF shell](ANCF_SHELLS.md) to press a tool into a panel or compute how a moving sphere and a deforming sheet exchange momentum. Both `ancf-shell` and `sparse-ancf-shell` solve the sphere and shell coordinates in the same Newton system. The feature is optional.

## Oblique impact

Build PhysJS and run `bun examples/ancf-shell-impact.ts`. The four corners of the cantilever lie in a plane. The material surface arches 50 mm above it. A 230 g sphere approaches the arch at (0.30, 0, −1.10) m/s. Over twenty 0.5 ms steps the peak normal force is 37.58 N and the maximum penetration is 4.577 mm. At 10 ms the sphere spins at 2.559 rad/s about Y.

For a flat strip, insert this field under `options` in the single-panel YAML example in the shell guide. The same fields work in version 1 JSON and in the TypeScript `AncfShellOptions` object.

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

The dense equivalents are `stepAncfShell` and `ancfShellContactResponse`. For static equilibrium use `solveAncfShell` or `solveSparseAncfShell` and omit `dt` when querying contact. `ancfShellResponse` and `ancfShellLoadResponse` continue to report the material resistance and distributed fields separately.

## Restraints, forces and inertia

Supply a positive `radius` in metres and a three-component `center` for each sphere. Optional `elements` restricts it to a list of distinct zero-based panel indices. All panels participate by default.

- Omit `mass` for a fully prescribed tool. To advance a tool, change the target `shell.prescribed` before stepping. Initial velocity alone does not advance a restraint.
- A positive `mass` in kg gives a solid sphere with isotropic moment of inertia 2mR²/5. `velocity` and `angularVelocity` set initial world rates in m/s and rad/s. The model's gravity and mass-proportional damping also act on the spheres. `totalMass` includes them.
- `fixed` has six booleans. The first three restrain X, Y and Z. The last three restrain the corresponding spatial spin components. `prescribed` uses target increments from rest, and `load` uses forces followed by torques. The default with mass is fully free. A static solve needs constraints on otherwise free motions. For normal indentation of a fixed horizontal plate, start in contact, set `fixed: [true, true, false, true, true, true]` and apply a negative Z load.
- `shell.sphereContact!.spheres[i]!.dof` gives the first index for sphere i in `rest`, `displacement`, `velocity`, `reaction`, `load` and `prescribed`. The first sphere starts at `12 * shell.shellNodes`. Add the first three displacements to the rest center for the current position. The last three coordinates accumulate world spin over time. Use the corresponding rates for angular velocity. Integrated spin components do not specify a finite rotation matrix.

## Surface geometry and proximity

`closestAncfShell(shell, point, elements?)` returns the nearest `element`, local `xi` and `eta` in [−1, 1], world `position` and unsigned `distance` to the selected surface before adding thickness. It works without probes. A probe uses the maximum positive depth, computed as the sphere radius plus the local `surfaceRadius` minus this distance. By default each probe contributes at most one contact, including at a shared edge. Both sides can make contact.

The default `surface: 'hermite'` uses all material surface gradients. `zeta` selects a depth from −1 to +1 across the physical stack and defaults to its middle, including `midsurfaceOffset`. The default `surfaceRadius` is half of each panel's reference thickness, giving a rounded envelope. To touch the actual deformed upper material face, select `zeta: 1` and `surfaceRadius: 0`. A chosen face is still two-sided.

For Hermite geometry, the solver converts each patch into a bicubic Bézier net, finds stationary distances on the cubic edges and bounds the squared distance over interior subdomains with degree-six Bernstein coefficients in both directions. Newton refinement locates regular interior minima. Failed subdivision or a singular active projection rejects the trial. A regular nearest point can move along a face or an edge. The tangent differentiates the stationarity equations restricted to that feature.

`surface: 'triangles'` uses the four nodal positions and the B–D diagonal used by Chrono 10. The geometric projection ignores material gradients and stack offsets and requires `zeta: 0`. Gradients still participate in transmitting a frictional couple.

## Several contacts on one sphere

When a sphere is squeezed between panels, set `patches` on that sphere to resolve each support. Each patch selects the greatest penetration on its assigned panels or triangle. The contacts share the same sphere velocity, angular velocity and inertia. Each patch computes its own friction limit and applies its own equal and opposite force and moment. The implicit solver sums all contributions to the load, derivative, stored energy and power.

| `patches` on the sphere | Grouping | Use case |
| --- | --- | --- |
| Omitted | All candidate panels in a single group | One nearest contact |
| `'connected'` | One contact per edge-connected component | Two sheets, a groove or several independent walls |
| `[[0, 1], [2, 3]]` | One contact per listed group of element indices | Several chosen regions of one folded sheet |
| `'triangles'` | One contact per triangle, requiring `surface: 'triangles'` | Reproducing independent Chrono collision facets |

Connected groups form once from the candidate panels selected by `elements`. Panels must share the indices of both endpoints of a mesh edge. Coincident nodes with different indices, panels that intersect in space and panels sharing only a vertex remain independent. Explicit groups replace `elements`. Use nonempty, disjoint groups with valid indices. Panels omitted from those groups are excluded.

The zero-based `patch` index on each reported point is stable across separation and a change of active element. Explicit groups retain input order. Connected components are ordered by the smallest panel index. Triangle groups follow increasing selected element index and then `triangle` index, with 0 for ABD and 1 for CDB. Unpartitioned probes omit both indices. `closestAncfShell` remains a nearest-surface query.

Use the following options with two independent panels. JSON, YAML and TypeScript accept the same `patches` choices.

```yaml
sphereContact:
  normalStiffness: 5000
  shearDamping: 6
  friction: 0.22
  spheres:
    - center: [0, 0, 0]
      radius: 0.025
      mass: 0.25
      velocity: [0.2, 0, -0.15]
      patches: connected
```

Run `bun examples/ancf-shell-slot.ts` for the complete release problem. The sphere starts between two free sheets with 5 and 6 mm of compression. Their initial forces in Z are +25 N and −30 N. After eight 0.25 ms steps the combined Z force has changed from −5 N to −1.573 N. As an independent static check, constrain both sheets and guide the sphere along Z. For displacement w in metres with both springs active, the net contact force in N is −5 − 10000w. The two stiffnesses add even when the net force vanishes.

Choose the groups according to the physical supports. A folded sheet can touch a ball at two locations within one connected component. Give those locations separate explicit groups. Multiple minima within one Hermite panel still produce a single contact. Splitting a smooth seam into two groups can apply the penalty twice. The independent triangle mode intentionally has this effect, including on an internal panel diagonal.

## Contact law and diagnostics

For penetration d, let f = 1 for `law: 'hooke'` (default) or √d for `'hertz'`. The elastic force is f k d with `normalStiffness` k in N/m or N/m³ᐟ² respectively. In a transient, project the relative velocity at the common point onto the normal from the shell toward the sphere. For that separating speed v the normal force is max(0, f (k d − c max(v, −d/dt))), where c is `normalDamping`. This limits damping during entry and prevents tensile contact.

Use `friction` together with positive `shearDamping`, `shearStiffness` or both. The force opposing slip has magnitude f (`shearDamping` + dt `shearStiffness`) times slip speed, capped by `friction` times normal force. `shearStiffness` is a one-step law without stored tangential displacement. Static solves use only normal elasticity. `stepAdaptive` uses backward Euler and requires zero one-step shear stiffness. Use shear damping for time refinement.

The force acts at `point` on the sphere radius. The shell receives the opposite force at its surface projection `position` plus the equivalent `shellMoment`. This couple acts against half the curl of the shell velocity using the full spatial gradients. Sphere spin and that local shell spin both enter the relative velocity. `force` and `torque` are the force on the sphere and its moment about the center. `normalForce`, `slipSpeed`, `sliding`, `depth` and `normal` describe the active law.

The report includes the combined external `load`, contact potential `pressureEnergy` in J, `dampingPower` and `frictionPower` dissipated in W, and a dense or CSR `tangent`. Supplying `dt` activates rate terms. The optional fourth argument supplies a trial velocity. The tangent differentiates the external load on the current branch with δv = δu/dt. It can be nonsymmetric. Contact activation, equal-depth ties and the friction cap can change branches. Modal analysis omits contact stiffness, so remove or restrain free probes for structural modes.

## Sweep checks and limits

The solver bounds the linear motion of all patch controls relative to the sphere from the prior accepted configuration. It rejects an unresolved crossing even when both endpoints are clear. `maxPenetrationFraction` limits depth relative to the combined radius and defaults to 0.9. Failed solves leave the committed state intact. Reduce the step or raise the stiffness if a deep or unresolved impact is rejected. The swept check is a safeguard against missed crossings. Forces use the accepted endpoint, with no direct time-of-impact impulse. Refine the time step to resolve the duration of an impact.

For two-way interaction with rigid bodies and sphere pairs, [bind massless probes to a 3D World](ANCF_SHELL_WORLD.md). To resolve a crossing between two clear endpoints, use [adaptive coupled stepping](ANCF_SHELL_WORLD.md#locate-an-impact-within-a-longer-interval). Unbound probes interact only with the shell. This model omits shell self-contact, contact patches with distributed pressure, rolling resistance and persistent static friction.

## Project Chrono 10.0.0 comparison

An isolated C++17 client used `ChElementShellANCF_3443` with continuous integration, `ChContactSurfaceMesh::AddFacesFromBoundary` with 25 mm swept radius, Bullet and `ChSystemSMC`. A 1 m square panel had one 50 mm ply with density 40 kg/m³, E = 60 kPa and ν = 0.2. The solid sphere had mass 0.25 kg and radius 25 mm. Hooke stiffness was 5 kN/m. Gravity and damping were zero. A second native run reproduced all 864 rows exactly.

The 432 single-step cases varied the corner winding, plate geometry, velocity in X (0, 0.4, 4 m/s), six lateral positions and four heights, including approaches on both sides, edges and a corner. The sliding probes used one-step stiffness 7.5 kN/m, friction 0.22 and dt = 0.5 ms. Sphere torque was recovered from the first spin increment and the known inertia. Native geometry was identical for flat and bowed z = 0.2x(1−x) panels. It used two triangles also for the saddle z = 0.16xy.

| Chrono local control | Rows | Peak difference with triangle geometry and one contact |
| --- | ---: | ---: |
| Clear | 162 | 0 |
| One active triangle | 216 | 5.29 × 10⁻⁵ N and 3.64 × 10⁻⁶ N m |
| Two active triangles on the diagonal | 54 | 40.001 N and 0.221 N m |

Chrono reports two contacts along the shared diagonal in those 54 rows. With `surface: 'triangles'` alone, PhysJS resolves one. Adding `patches: 'triangles'` on the sphere reproduces all 432 contact counts. On the 54 double contacts the largest force difference drops to 4.23 × 10⁻⁵ N, and the torque difference to 2.01 × 10⁻⁶ N m.

Switching to Hermite curvature changes the gap and can even reverse which side the sphere touches. The penetration guard rejected 18 bowed and 6 saddle poses in the same set. The peak accepted force differences against the triangle reference were 290.001 N and 189.170 N respectively. In an independent check, a probe 44 mm along the normal of the bow at (0.37, 0.65) m produces exactly 30 N with the curved model. The corner triangles give zero there.

For the transient comparison the sphere began at (0.72, 0.38, 0.051) m with velocity (0, 0, −1) m/s over the flat panel. The three support cases used a free panel, 10⁸ kg added to all four corner translations, or that mass added at the two X = 0 corners. The gradients stayed free. Each trajectory supplied 48 samples at 0.5 ms intervals. The table gives maximum absolute component differences across the three trajectories at each step size.

| Step | Sphere position | Sphere velocity | Corner position | Contact force |
| ---: | ---: | ---: | ---: | ---: |
| 0.500 ms | 0.432 mm | 0.1051 m/s | 1.206 mm | 3.633 N |
| 0.250 ms | 0.222 mm | 0.0541 m/s | 0.713 mm | 1.877 N |
| 0.125 ms | 0.113 mm | 0.0274 m/s | 0.384 mm | 1.382 N |

Chrono used linearized implicit Euler, sparse LU and `SetContactStiff(false)`. PhysJS used fully coupled backward Euler, `formulation: 'chrono-10'` and triangle geometry. The reported native force and converged endpoint force occur at different stages of the step. Peak trajectory differences fell at each refinement for all three supports. Individual end samples sometimes differed more at a smaller step.

### Simultaneous contact controls

A second client measured 825 fresh single-step cases with the same material, sphere and contact parameters. It disabled collision within the shell mesh. Each of the five arrangements used 11 lateral offsets, five heights and three speed factors v = 0, 0.4 and 4. The initial velocity was v(1, 0.4, −0.5) m/s and spin was v(10, −6, 4) rad/s. Each corner translation carried 10⁸ kg of additional mass. The following table shows peak absolute differences from the native sphere force with triangle geometry.

| Support | One nearest contact | `patches: 'connected'` | `patches: 'triangles'` |
| --- | ---: | ---: | ---: |
| Internal diagonal | 60.194 N | 60.194 N | 0.000086 N |
| Two panels sharing an edge | 60.217 N | 60.217 N | 0.000164 N |
| Parallel slot | 25.000 N | 0.000103 N | 0.000103 N |
| Inclined V | 48.823 N | 0.000237 N | 0.000237 N |
| Three orthogonal walls | 64.338 N | 0.000594 N | 0.000594 N |

The peak torque difference with independent triangles was 1.37 × 10⁻⁶ N m. The contact count agreed in 816 of 825 cases. The nine differences occurred at exact tangency on one supporting plane, where reported native contact can have a tiny nonzero force. A finite sphere also overlaps the edge of the neighboring triangle before it reaches a seam. For a center 45 mm above the plane and 12 mm to the side of the shared edge, Chrono and the independent triangles give a normal resultant of 41.56 N with a 4.42 N lateral component. A connected sheet gives 25 N and zero lateral force.

For the slot, V and three walls, a separate run removed all added masses and released the sphere and panels together. Each trajectory started at (2, 1, 2) mm with velocity (0.1, 0, −0.15) m/s. The integrators matched the single-panel experiment above. PhysJS used `patches: 'connected'` with triangle geometry. The following maxima cover 16 samples at 0.5 ms intervals per arrangement, with no friction. A second native generation reproduced the 825 local and 144 transient rows exactly.

| Step | Sphere position | Sphere velocity | Corner position | Contact force | Different counts |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 0.500 ms | 0.228 mm | 0.0433 m/s | 1.222 mm | 2.965 N | 3 of 48 |
| 0.250 ms | 0.114 mm | 0.0223 m/s | 0.645 mm | 1.548 N | 1 of 48 |
| 0.125 ms | 0.057 mm | 0.0115 m/s | 0.331 mm | 0.792 N | 0 of 48 |

Run `cd functions && bun test tests/ancf-shell-contact*.test.ts tests/ancf-shell-patches.test.ts` for the native regression subset and independent checks of the curved witness, energy, support forces, momentum balance, oblique slip, active-feature derivatives, adaptive contact oscillator, filtering and rollback.
