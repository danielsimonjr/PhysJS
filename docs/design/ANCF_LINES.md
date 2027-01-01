# Distributed contact on ANCF cables

The [example](../../examples/ancf-lines.ts) launches two parallel cables at each other with different axial velocities and different meshes. Run `bun examples/ancf-lines.ts` after building to see swept pair discovery, the resultant on the upper strand and the power lost to friction.

Supply the following `selfContact` to `createAncfCable`, `createSparseAncfCable` or a version 1 JSON or YAML scenario. Put all strands in one [cable model](ANCF_CABLES.md).

```ts
const selfContact = {
  cableRadius: 0.025,
  normalStiffness: 5000,
  normalDamping: 20,
  friction: 0.25,
  shearDamping: 5,
  automatic: { maxSpacing: 0.01 },
};
```

Choose one contact model for the network. The existing [explicit pairs](ANCF_CONTACT.md#contact-between-strands-or-folds) apply point forces at isolated crossings. The new `automatic` option integrates pressure over the cable length, including parallel overlap. In TypeScript, narrow the configuration with `'automatic' in config` or `'pairs' in config` before reading mode-specific fields. `sphereContact` can coexist with either mode.

## Search and filtering

- By default every span can interact with every sufficiently distant portion of its own strand and with every other strand. Set `automatic.scope` to `'within'` for self-contact only or `'between'` for distinct strands only. A strand is a connected component of the full element graph, including branches and rings.
- `automatic.elements` restricts both sides to listed element indices. Connectivity and shortest material paths still include omitted spans. Identical spans and any shared node are excluded. On the same strand, the shortest **unstretched** path between the two closest endpoints in the graph must exceed `automatic.exclusionLength` in metres. This defaults to one collision diameter. A larger distance can suppress spurious near-neighbor loads during compression. It can also suppress real contact after a tight fold.
- `discoverAncfCablePairs(s)` returns conservative candidates for the current shape. `discoverAncfCablePairs(s, trialDisplacement)` includes the linear sweep from the accepted displacement to that trial. The trial argument is the full displacement vector relative to the reference configuration.
- Bounds cover all four Bézier controls of each cubic at both ends of a step, so an arch between clear nodes can still enter the search. The algorithm counts projected interval overlaps on all Cartesian axes, sweeps along the least crowded axis, tests remaining bounds, filters by topology and sorts the surviving span pairs by their two element indices. The report contains `axis`, `spans`, the number of one-axis overlap `tests` and the sorted `candidates`. Candidate indices are local to this report.
- The axis search needs O(M log M) sorting for M selected spans. The number of active interval tests can still approach M(M−1)/2 for coincident geometry. Filtering walks the local graph around each affected span. A test with 512 unit spans separated along z by 0.1 m chooses z and runs zero pair tests at rest. Translating one cable by 0.16 m produces two swept candidates from 130,816 possible pairs.

## Measuring pressure and motion

`sampleAncfCablePairs(s, h)` reports contact at the current material state without assembling a tangent or advancing the system. A positive h enables velocity-dependent forces with the specified one-step friction duration. Omit h for elastic forces. This query also works with explicit pairs. Use `ancfCableResponse` or its sparse equivalent for forces with the structural tangent. Read `s.lastSelfContact` after a successful solve.

For each candidate source element of nominal length L, divide it into n = ceil(L / maxSpacing) equal intervals. Each interval has two Gauss stations. At each station, independently for each eligible target strand, minimize distance to the target cubic spans by evaluating endpoints and all real stationary roots in [0, 1]. Keep the nearest projection on that strand. Two target spans meeting at a knot cannot duplicate the same load. Distinct strands can act simultaneously on a common source. Repeat with the roles reversed. Each sample has weight w = L / (4n) metres, including the factor 1/2 for the two passes.

- At each active sample, `a` is the source and `b` the target. The normal points from A to B. `pair` indexes `report.discovery.candidates` in either orientation. `referenceWeight` is w. Forces, moments, energies and losses already include this weight. Sum `report.load` over the position coordinates of all nodes on one strand for its force. Include slope loads when computing angular momentum or work.
- `discovery.stations` counts source stations visited and `projections` counts individual cubic projections. `unresolved` lists candidate indices with actual overlap for which neither source span encountered the opposite strand at any station. Response queries expose the missing samples. A solve rejects such an increment. Reduce `maxSpacing` before retrying. Each span accepts up to 65,536 intervals.
- Use Hooke stiffnesses in N/m² and dashpot coefficients in N s/m². For Hertz multiply the units by m⁻¹ᐟ². The pressure and slip laws follow [cable contact](ANCF_CONTACT.md#forces-rates-and-work). A uniform Hooke overlap δ across two coextensive lines of nominal length L produces a resultant kₙ δ L and energy kₙ δ² L / 2. The measure is independent of current stretch. For a fixed source coordinate, normal pressure is the negative derivative of the weighted contact energy. The closest target coordinate is stationary or constrained at an endpoint.
- Each accepted step includes a sweep of the bicubic difference surface for every candidate. The solver rejects excessive overlap and hidden strikes between clear configurations. These checks support implicit stepping and load increments. Dense and sparse models use the same projections, dissipation and tangent. A failed increment leaves the last accepted state and reports unchanged. Use fixed steps for one-step shear stiffness. Adaptive backward Euler is available with rate-only friction.

### Friction for nearly parallel spans

The nodal slope has no twist degree of freedom, and line contact does not read the optional twist coordinate of a [7-DOF cable](ANCF_CABLES.md#optional-cable-torsion-7-dof-mode). The [point-contact spin fit](ANCF_CONTACT.md#geometry-and-angular-balance) observes rotation of the line of centers when the material tangents are nearly parallel. Here that observation is restricted to the missing common spin. This preserves axial slip even for exactly parallel cables. Let tᵢ be unit tangents, n the normal, d the centerline distance, Δ = d n, v the relative material velocity B minus A and P(x) = I − x xᵀ for a unit vector. Use

```text
b = (t_A + sign(t_A · t_B) t_B) / 2
q = P(n) b
H = q qᵀ
λ = max(0, 1 − |t_A × t_B|² / 0.04)²
G = P(t_A) + P(t_B) + λ H
G Ω = t_A × ṫ_A + t_B × ṫ_B + λ H (n × v) / d
slip input = v − Ω × Δ
```

Compute force density F from the pressure and friction laws. The transpose of this velocity mapping gives a force density F + λ (H m) × n / d on B and its opposite on A, with G m = F × Δ. Each side also receives a bending moment density tᵢ × (m × tᵢ). These cancel the couple of the two offset forces. The power includes the work of both bending moments. The implicit tangent differentiates the closest target coordinate, normal, rotation fit, friction limit and force distribution on the current smooth branch.

## Quantitative checks

[Mechanical tests](../../functions/tests/ancf-lines.test.ts) cover both material directions, unequal meshes, multiple strands, folded self-contact, projection and force derivatives, slip power under common spin, JSON/YAML, static support reactions and rollback.

For two parallel 5 kg cables of length 1 m with initial separation 0.051 m and closing speed 1 m/s, take h = 0.002 s. With a 0.05 m diameter the unresisted terminal overlap is 0.001 m. Damping during the first impact step is limited to the penetrating part of the motion. With K = 5000 + 20/h, the implicit resultant is K × 0.001 / (1 + 2 K h² / 5) = 14.6484375 N. Both dense and sparse solutions agree within 10⁻⁸ N.

For perpendicular lines whose centers are separated by z = 0.04 m, use D = 0.05 m and a = √(D² − z²). Integrating the Hooke law gives F_z = 2 kₙ z [D asinh(a/z) − a] = 1.862943611 N. Each row uses n quadrature intervals per one-metre element. The contact boundary can cut an interval, so the error need not decrease monotonically.

| n | PhysJS force (N) | Weighted Chrono cloud control (N) |
| ---: | ---: | ---: |
| 4 | 0, unresolved | 0 |
| 8 | 1.076865 | 1.076869 |
| 16 | 2.337086 | 2.337087 |
| 32 | 1.859455 | 1.859456 |
| 64 | 1.859117 | 1.859118 |
| 256 | 1.863176 | unmeasured |

### Project Chrono 10.0.0 controls

The [126 native observations](../../functions/tests/fixtures/chrono-cable-lines.csv) use the [SMC setup](ANCF_CONTACT.md#project-chrono-1000-measurements) with two separate meshes, 10⁹ kg translational nodal masses and free slopes. A runs along x centered at (0.5, 0, 0). B is centered at (0.5, 0, gap), with tangent (cos angle, sin angle, 0) and the listed velocity. The two collision radii are 0.025 m. Take one native step of 1 ms divided by `rate`. Read contact counts and the total force on each collision surface after `ComputeContactForces`.

With `sampled = −1`, each mesh uses one `ChContactSurfaceSegmentSet` segment between its full-length endpoints. All 42 controls gave zero hits in this build, including overlapping pairs. For the positive controls replace one surface at a time by a `ChContactSurfaceNodeCloud` on strand 0 or 1. Place its 2n nodes at the Gauss locations, connect consecutive nodes with cable elements and disable cloud self-collisions. Each contactable reports 1 kg contact mass. The reduced mass converts native Gₙ = 40 and Gₜ = 10 to normal and shear damping coefficients 20 and 5. Use Kₙ = 5000, Kₜ = 2500 and μ = 0.25. Scale each raw force by 1/(4n) and sum the two directions to obtain a line-load control.

The [comparison test](../../functions/tests/ancf-lines-chrono.test.ts) matches all 1,320 sampled hits in the 84 cloud runs. The largest absolute force-component difference is 9.32 × 10⁻⁶ N per weighted direction and 1.06 × 10⁻⁵ N after summing. Six coarse cases miss the overlap in both directions and appear in `unresolved`. The comparison covers straight-line pressure, axial sliding, saturation and normal rates at the initial state. It does not validate curved contact dynamics or establish native segment-to-segment equivalence.

### Limits

Contact is a finite quadrature approximation. Refine both the structural mesh and `maxSpacing` for localized contact, grazing or large stretch. A station sees only one projection per connected target component. A second simultaneous fold on the same component can be masked, and the unresolved check cannot identify every partially sampled patch. Use explicit independent pairs for isolated contacts that must be tracked separately. Contact within one element, adjacent elements and frictional spin about a collinear end-to-end contact are unsupported. Singular projections, an indeterminate spin fit and exhausted distance or sweep budgets can reject a step. At changes of nearest feature, stick/slip branch or contact set, the tangent can jump. The sweep follows interpolation of nodal coordinates and does not locate a time of impact.
