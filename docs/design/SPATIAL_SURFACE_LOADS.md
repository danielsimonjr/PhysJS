# Distributed loads on moving quadrilateral shells

Use `surfaceLoads` on a [spatial shell](SPATIAL_SHELLS.md) to apply pressure, hydrostatic head, tangential or transverse traction and distributed moments. The loaded surface can lie anywhere through the material thickness. A force on the front or back face turns the shell through its offset from the midsurface.

Run `bun run build` and `bun examples/spatial-surface.ts` to model a 1 m wide gate with a 0.39 m water depth. The [example](../../examples/spatial-surface.ts) creates a YAML scenario, equilibrates the gate, halves the applied water pressure and advances the flexible gate by 4 ms. The still-water load on the flat gate initially acts 0.13 m above the bottom and totals 746.05 N along positive Z.

## Setup

Both `spatial-shell` and `sparse-spatial-shell` accept these fields in version 1 JSON and YAML scenarios. Index elements from zero. Keep the four corner values in the order of the element's node list. A scalar pressure or a three-component vector instead supplies a uniform field.

```yaml
surfaceLoads:
  - element: 0
    zeta: -1
    hydrostatic:
      density: 1000
      point: [0, 0.39, 0]
      gravity: [0, -9.81, 0]
  - element: 0
    zeta: -1
    traction: [12, 0, 0]
    couple: [0, 1, 0]
```

- `pressure` in Pa acts along the current geometric normal. Use negative pressure or reverse `scale` for the opposite direction. For an outward-oriented closed hull, external water pressure has negative scale.
- `traction` in N/m² and `couple` in N m/m² act in world axes. Each accepts one vector or four corner vectors. All ordinary fields interpolate bilinearly. A field can combine the three components and a hydrostatic load. Additional entries on the same panel add linearly.
- `zeta` is the signed fraction of the half-thickness from −1 to +1, with zero at the midsurface. Each corner follows its rotating reference director.
- `area` defaults to `current`. Select `reference` for loads specified per undeformed face area. The normal and application point still follow deformation. The tensor-product Gauss `order` may be 1, 2, 3, 4, 5 or 7 per axis, with 4 the ordinary default.
- `scale` multiplies the whole entry and defaults to 1. Call `setSpatialShellSurfaceScale(shell, index, value)` to edit it by load index. A static solve ramps from the previous successful value, initially zero. A dynamic solve uses the target throughout the step. Failed static, implicit or adaptive solves retain the prior accepted scale and motion. The target remains available for retry.

Use `spatialShellSurfaceResponse(shell)` or `sparseSpatialShellSurfaceResponse(shell)` to query the requested loads at the current pose. Optional displacement and quaternion buffers let you evaluate another pose without changing the state. The response contains these quantities.

| Quantity | Meaning |
| --- | --- |
| `force` | Assembled world force and moment in six consecutive entries per node |
| `projected` | Nodal force and moment before the optional native active-block assignment |
| `wetArea` | Estimated current immersed area in m² per field, zero for fields without water |
| `tangent` | Derivative of `force` with respect to nodal translations and left rotation increments, dense or CSR |

The original per-element `pressure` array remains additive. Query it separately with `spatialShellPressure`. Each response excludes nodal loads and the other pressure channel. Specifying both channels for the same physical pressure applies it twice.

## Moving face and waterline

At a corner, the face location is the deformed midsurface point plus a rotating arm a. At a surface station the bilinear map gives x and the oriented area vector A = xᵣ × xₛ. With n = A/|A|, the pressure and traction contribute Nᵢ (p n + T) dS to corner i. The corner moment includes both Nᵢ M dS and the arm crossed with that corner force. This projection preserves the total wrench on the moving face and its virtual work. Newton assembly differentiates the oriented area, pressure gradient, rotations and moment arms. The tangent generally lacks symmetry on open surfaces.

For a free surface through the world point x₀, hydrostatic pressure is max(0, ρ g · (x − x₀)). Supply positive `density` in kg/m³ and a nonzero world `gravity` in m/s². This acceleration defines the pressure gradient only. Set shell gravity separately for the weight of the panel.

The default current-area rule clips the bilinear head at zero. The algorithm splits each parameter interval at boundary crossings and integrates the wet portion of each column. This resolves a narrow strip below the first ordinary Gauss station and two separate wet regions on a saddle. The pressure is zero on the moving waterline, so the first variation has no boundary-force term. A fully dry panel has zero water tangent at initial touch. Partial strips use seven-point integration along the strip with subdivision where the waterline denominator varies rapidly. Along the clipped column two points suffice for the cubic pressure force integrand. Wetted area uses seven points per axis on these strips because the norm of the area vector can vary non-polynomially.

Choose `hydrostatic.integration: gauss` for fixed station sampling. Reference-area and Chrono comparison fields require this rule and select it automatically. It can miss a shallow immersed region or change tangent abruptly when a station crosses the free surface. In clipped mode the field's `order` controls any ordinary pressure, traction and couple. The water integral uses its own stations.

The model assumes still water at a prescribed level with constant density. It excludes added mass, waves, sloshing, pressure changes in sealed chambers and dynamic fluid feedback. Clipping is numerical and uses bounded subdivision. Refine severely distorted faces or regions of rapid curvature. An offset face must have regular tangents. Use the [Reissner formulation](REISSNER_SHELLS.md) when significant moments about the normal require an independent drilling response.

## Project Chrono 10.0.0 comparison

Select `convention: chrono-10` on a Reissner midsurface field for the measured ChElementShellReissner4 conventions. Leave `area` unspecified and `zeta` at zero. The default quadrature order in this mode is 1. The following differences affect both forces and reactions.

1. The native Jacobian is the product of the two **reference midpoint tangent lengths**. It stays constant under deformation. The normal still follows the geometric surface. Chrono's native natural corner signs are (++), (−+), (−−), (+−). Enter all PhysJS values in node order.
2. The native couple components enter the rotational equations in the local node axes. The response rotates them to world coordinates using each receiving node's orientation.
3. In the measured native active residual, fully fixed nodes consume no loader block. With corners 0 and 3 fixed, corners 1 and 2 receive projected blocks 0 and 1. The compatibility rule reproduces that assignment. `projected` still reports the original corner actions. Use the default consistent convention to retain the physical loads at constrained nodes for support reactions and resultant balance.

An independent C++ control used ChSystemSMC, one thread, sparse LU, implicit Euler, 20 maximum iterations and absolute and relative tolerances of 1e−12 and 1e−11. Gravity and damping were disabled. The rectangular corners in metres were (0,0), (1,0), (1,0.6), (0,0.6). The trapezoid used (0,0), (1.05,0.03), (0.91,0.66), (−0.04,0.56). All corners had initial Z = 0 and identity rotation. The single isotropic layer used density 40 kg/m³, thickness 0.05 m, E = 60 kPa, ν = 0.2, transverse factor 5/6 and drilling factor 0.1. PhysJS used `inertia: panel` and `shearInterpolation: material`.

Test both free and clamped panels with nodes 0 and 3 fixed in the clamped case. ChLoaderPressure supplied −8 Pa at one and four points per axis. A custom ChLoaderUVdistributed client supplied the next three fields at four points per axis using native coordinates r and s.

- Pressure 7 + 2r − 1.5s + 3rs Pa and traction (0.6 − 0.4r, 0.8s + 0.2rs, −0.2 + 0.5rs) N/m².
- Head pressure 25 max(0, 0.23 − y) Pa at each current point.
- Couple density (0.3 + 0.1rs, 0.18s, −0.15r) N m/m².

The recorded states included four prescribed poses and independent trajectories over 48 ms. Load scale was 1 through 16 ms, zero through 32 ms and −0.5 thereafter. Across 6,080 nodal records with the same pose supplied to both engines, peak differences for nominal and assembled forces were 8.89e−16 N. The moment differences were below 2.78e−17 N m.

For independent trajectories, the table gives peak absolute component differences and shortest orientation angles over both supports, all loads, nodes and times. The dense solver used both step sizes. Sparse results at 2 ms agreed to the precision shown.

| Panel | Step, ms | Position, m | Velocity, m/s | Angle, rad | Spin, rad/s |
| --- | ---: | ---: | ---: | ---: | ---: |
| Rectangle | 2 | 1.5284e−8 | 8.6572e−7 | 7.2510e−8 | 6.0506e−6 |
| Rectangle | 1 | 1.6337e−8 | 9.3133e−7 | 9.0423e−8 | 1.5788e−5 |
| Trapezoid | 2 | 1.2831e−5 | 5.1907e−4 | 3.5378e−4 | 1.4813e−2 |
| Trapezoid | 1 | 1.3340e−5 | 5.7545e−4 | 3.7000e−4 | 1.6619e−2 |

The trapezoid motion difference persists when the step is halved. [Local tangent axes and orthogonal cell inertia](REISSNER_SHELLS.md#distorted-reissner-panels) reduce this difference in the clamped uniform and hydrostatic pressure controls. The direct projection checks isolate it from the load mapping at a common pose. The default consistent convention changes area, moment axes, water integration and fixed-node reactions. Its largest position difference against these same native runs was 5.30e−4 m at 2 ms.

The [tests](../../functions/tests/spatial-surface.test.ts) use a [152-record native subset](../../functions/tests/fixtures/chrono-spatial-surface.csv), compare all 24 derivative columns with central differences, check the hydrostatic center of pressure, and verify buoyancy and pressure-volume work on a sheared enclosure. The through-thickness and clipping checks use analytical references. The native controls cover midsurfaces with fixed Gauss sampling.
