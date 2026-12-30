# Triangulated fiber sections for spatial beams

A beam can yield at its outer surfaces while its core remains elastic. After unloading it can carry tensile and compressive stresses that balance each other. To resolve that pattern, set `cosserat.fiberSection` on a [midpoint member](COSSERAT_BEAMS.md) or [spline beam](BEAM_SPLINES.md). The same section supports elastic composites, stress recovery, combined axial and bending loads, independent hardening histories and [consistent inertia](SPLINE_INERTIA.md).

Use the [finite material strain option](#finite-material-strain) for stretch, shear and twist coupling at the material points.

Build with `bun run build` and run `bun examples/fiber-beam.ts`. The [example](../../examples/fiber-beam.ts) applies a tip couple to a one-metre cantilever, releases it, reverses the load and releases it again.

| Tip moment (N m) | Root curvature (1/m) | Tip Y (mm) | Peak axial stress magnitude (Pa) | Cumulative dissipation (J) |
| ---: | ---: | ---: | ---: | ---: |
| 0.30 | 0.175781 | 87.672 | 866.70 | 0 |
| 0.45 | 0.331739 | 164.401 | 1000 | 0.026774 |
| 0 | 0.068067 | 34.021 | 300.05 | 0.026774 |
| −0.45 | −0.331739 | −164.401 | 1000 | 0.080323 |
| 0 | −0.068067 | −34.021 | 300.05 | 0.080323 |

## Building the section

Define vertices in the beam's local Y,Z plane in metres and give three zero-based vertex indices per triangle. Either winding works. Every triangle contributes its full area. The constructor checks indices, repeated triangles and degeneracy. Provide a nonoverlapping mesh. Shared edges and disconnected parts are allowed. Represent a void by omitting its area.

```ts
import {
  cosseratFiberProperties,
  cosseratFiberSectionResponse,
  type CosseratFiberSection,
} from '@danielsimonjr/physjs';

const mesh: CosseratFiberSection = {
  vertices: [[-0.08, -0.04], [0.08, -0.04], [0.08, 0.04], [-0.08, 0.04]],
  triangles: [[0, 1, 2], [0, 2, 3]],
  materials: [{ young: 62500, shear: 25000, yield: 1000, hardening: 7500 }],
};
const member = {
  ...cosseratFiberProperties(mesh, 78.125),
  up: [0, 1, 0],
  nodes: [0, 1],
};
const loaded = cosseratFiberSectionResponse(mesh, [0, 0, 0, 0, 0, 0.5]);
const released = cosseratFiberSectionResponse(mesh, [0, 0, 0, 0, 0, 0], loaded);
console.log(member.area, loaded.stress, released.fibers);
```

Returning to zero prescribed curvature in this short sample can leave a reaction moment. The cantilever example instead removes the applied moment and solves for the remaining curvature.

- `cosseratFiberProperties(mesh, density)` supplies the member's geometry, uniform mass density and `cosserat.fiberSection`. Its area moments, centroid and signed inertia product come from the same cross section. It uses the centroidal polar area moment for the nominal `torsion` field and area-mean moduli for the nominal material fields. The mesh supplies all elastic and yield response. To use different mass properties, supply the beam geometry and inertia fields separately.
- Provide one material globally, or one per vertex with the default `materialRule: 'vertex'`. Set `materialRule: 'triangle'` for one material per triangle. The vertex rule linearly interpolates elastic moduli, yield stress and hardening slopes in the triangle. Use separate vertices or the triangle rule across a material discontinuity.
- The elastic moduli `young` and `shear` must be positive. Supply positive `yield` to enable axial plasticity. Optional `hardening` and `kinematicHardening` are nonnegative and default to zero. All five parameters use Pa. All vertices of one triangle must agree on whether yielding is enabled. Use a [resultant law](COUPLED_COSSERAT.md) on other members as needed. A single section cannot combine a fiber law with `cosserat.plasticity`, `rigidityMatrix` or `endRigidityMatrix`.
- `quadrature: 3` uses three equal positive area weights at barycentric permutations of (2/3,1/6,1/6). It integrates the small-strain elastic energy exactly for constant triangle properties. `quadrature: 6` uses a positive degree-four rule. For engineering strain the defaults are six points for varying vertex data and three otherwise. Refine across a moving yield front. The example uses 24 strips and mirrors the triangles about Z=0. An asymmetric integration pattern can introduce a small out-of-plane moment on partially yielded strips.
- The same fields work in JSON and YAML version 1 spatial beams. Use `serializeContinuum` on the options containing `member` to include the computed mass properties. A member's cross section remains fixed along its reference length.

## Reading material results

The six section strains are axial strain, engineering shears XY and XZ, twist rate, and curvatures about Y and Z. The six components of `stress` are axial force, two shears, torque and two bending moments. The full `tangentMatrix` differentiates those resultants with respect to the six strain measures.

At a longitudinal section, inspect `spatialBeamSection(model, element, t).cosserat!.fibers`. A yielding spline requires an actual longitudinal Gauss coordinate. The same fiber array is available in the midpoint or station response. Each entry contains the triangle number, local Y and Z coordinates, tributary area, local strains, axial and two shear stresses, signed plastic strain, accumulated plastic strain, increment magnitude and axial tangent. Stresses and the axial tangent are in Pa.

For a fiber response the arrays `plasticStrain`, `accumulated` and `increment` each have one entry per integration fiber, ordered by triangle then quadrature point. Reuse an independent response as history only with the same strain measure, mesh, materials and integration order. The model's `plasticHistory` stores each yielding station's signed block followed by its accumulated block. A station with mixed materials retains zero slots for the elastic fibers. An entirely elastic section needs no state. [Checkpoints](COSSERAT_BEAMS.md) validate the assembly before restoring a dense or sparse model. The tests mix history widths in one beam and verify restart, adaptive rollback and failed Newton solves.

## Engineering strain mechanics

For a fiber at (y,z), the local deformation components follow the rigid cross-section assumption.

```text
e  = ε + z κy − y κz
gy = γy − z κx
gz = γz + y κx
```

With axial modulus E, shear modulus G, initial threshold Y, isotropic slope H, kinematic slope B and prior signed and accumulated plastic strains p,a, the axial update is

```text
ξ = E (e − p) − B p
d = max(0, |ξ| − Y − H a) / (E + H + B)
p′ = p + sign(ξ) d
a′ = a + d
σ = E (e − p′)
τy = G gy
τz = G gz
```

During flow the axial slope is E(H+B)/(E+H+B). Otherwise it is E. Integrate [σ, τy, τz, yτz−zτy, zσ, −yσ] with the same positive area weights used for the tangent and energies. This couples axial force and both bending moments as individual fibers yield or unload. The elastic energy density of one fiber is ½[σ(e−p′)+τy gy+τz gz], with additional stored hardening ½(H a′²+B p′²) and irreversible work Yd.

The generalized `elasticStrain` is the six-component deformation that would give the current resultants under the original elastic matrix. It cannot encode self-equilibrated residual stress. Use the reported `elastic` energy, which integrates the actual elastic strain at each fiber. The released cantilever above retains about 0.001928 J of elastic energy.

## Finite material strain

Set `strainMeasure: 'green-lagrange'` on a `CosseratFiberSection` for Green strain elasticity and optional axial yielding. This choice works in the standalone section, both spatial solvers, spline spans, adaptive steps, checkpoints and version 1 JSON and YAML. The default `'engineering'` leaves the small-strain law and history layout unchanged. Use the same measure, quadrature and materials for an entire loading history.

Run [the force-controlled example](../../examples/green-fiber.ts) with `bun examples/green-fiber.ts`. It loads a one-metre bar to 15% extension and removes the load. With E = 62500 Pa, Y = 3000 Pa, H = 7500 Pa, B = 3750 Pa and area 0.0128 m², the peak Green strain is 0.16125. The signed plastic strain p = (E × 0.16125 − Y)/(E + H + B) reaches 0.09597458. The second Piola stress is 4079.714 Pa and the applied force is 60.05339 N, including the stretch factor of 1.15. At zero force the permanent extension is √(1 + 2p) − 1 = 0.09176424 m and the cumulative dissipation is 3.685424 J. This unloading path stays elastic.

### Kinematics and stress

Let a, b, c be the three local linear deformation increments at a fiber, including the curvature contributions above. For a straight beam set J₀ = 1. For an initially curved spline take the reference tangent projected on local X and add z κ₀y − y κ₀z using the initial director curvature. This J₀ is the reference volume per unit area and centerline arc length. At each sampled station the solver checks every triangle vertex for a positive reference and current determinant. Because the determinants vary linearly over each triangle, this also checks its edges and interior. It does not guarantee a positive determinant between longitudinal stations.

```text
v   = (1 + a/J₀, b/J₀, c/J₀)
F   = [v, Y, Z]
E11 = (v · v − 1) / 2
2 E12 = v₂      2 E13 = v₃
S11 = E (E11 − p)
S12 = G v₂      S13 = G v₃
P X = v S11 + Y S12 + Z S13
```

The plastic update uses the same scalar return map with E11 as strain and S11 as stress. The axial plastic strain is additive in the Green measure. This reduced model has no three-dimensional multiplicative plastic flow or lateral contraction. Compression can produce a negative tangent even before the section collapses. Check stability and load path sensitivity, particularly near limit points.

The fiber entries `gradient`, `strain`, `stress`, `firstPiola` and `referenceJacobian` give v, (E11, 2 E12, 2 E13), (S11, S12, S13), P X and J₀. The scalar `tangent` is dS11/dE11. Integrate the nominal traction P X and its first moment for section resultants. The six-by-six derivative includes both the material modulus and the geometric term proportional to S11. This geometric term remains active during perfect plastic flow. `elasticStrain` reports the deformation equivalent to the current resultants under the nominal straight-section stiffness. Use the actual fiber data for strain recovery. `shearElastic` and the cut's `shearDensity` include the XY and XZ shear energies from twist. Section energy and dissipation include the factor J₀. Mass properties and damping are separate reference inputs.

The six-point degree-four rule integrates elastic energy for a straight homogeneous triangle exactly. For a linear variation of the moduli across a straight triangle, the seven-point degree-five rule is exact. These are the corresponding finite-law defaults. Explicit three-point integration is useful for material comparisons but can under-integrate torsion and bending. Refine the section for curved references and moving yield fronts.

### Independent Chrono controls

The [finite-fiber tests](../../functions/tests/green-fiber.test.ts) use measured subsets of three Project Chrono 10.0.0 experiments. The stock `ChElasticityCosseratMesh` uses small material strain. For a finite-strain control a separate C++ driver evaluates native `ChElementBeamANCF_3243` strain and stress inside an external `ChElasticityCosserat` section. All captures below use E = 62500 Pa, Poisson ratio zero, shear factors one and a 0.16 × 0.08 m rectangle.

1. **Elastic resultants.** For a unit length, put the tip and both axial slopes at X + e, where e contains axial and two shear increments. For transverse axes d set the two slopes to d ∓ (κ × d)/2. The middle section then has orthonormal transverse directors and the prescribed curvature. Integrate `GetPK2Stress` transformed to nominal traction with a 3 × 3 Gauss rule. Across [28 mixed cases](../../functions/tests/fixtures/chrono-green-sections.csv) including ±28% extension and twist up to 4 rad/m, peak differences were 3.42e−13 N and 2.89e−15 N m. All tangent entries agreed with five-point numerical differentiation within 2.14e−8 in SI units. The engineering law differed by up to 102.861 N and 1.111 N m.
2. **Plastic cycles.** Split the rectangle into two triangles and use three stations per triangle. Feed native `GetGreenLagrangeStrain` axial values to six independent unit-area `ChPlasticityCosseratLumped` laws. Use the example's moduli and yield threshold with either its hardening or perfect plasticity. Across 264 material updates in [22-step cycles](../../functions/tests/fixtures/chrono-green-yield.csv) the stress difference stayed below 2.57e−11 Pa, and signed and accumulated strains agreed within 8.89e−16.
3. **Elastic transients.** Supply the external ANCF section to `ChElementBeamIGA` with independent line inertia from ChInertiaCosseratSimple at density 1.25 kg/m³, area 0.8 m² and transverse moments (0.001, 0.002) m⁴. Use degree 1, 2 or 3, one or two equal spans and p integration points for degree p. Apply either (70, 0, 0) N or (45, −4, 3) N plus a tip-local torque of (0.15, −0.08, 0.13) N m for eight 4 ms steps. Release for four steps, reverse for eight and release for four. Use implicit Euler, sparse LU, no gravity or damping, lumped masses, averaged moments, body-frame angular inertia and, for splines, span logarithms and equal mass shares. Across [288 states](../../functions/tests/fixtures/chrono-green-motion.csv) the largest tip component errors were 2.30e−11 m, 8.44e−10 m/s and 1.05e−8 rad/s. Peak rotation difference was 2.87e−10 rad. The engineering model differed by up to 0.02533 m. This compares the elastic beam trajectory with the external section driver. The plastic control checks prescribed material cycles separately.

## Analytical benchmarks

For a rectangular section of depth 2c = 0.16 m in Y and width b = 0.08 m in Z, use E = 62500 Pa, yield stress Y = 1000 Pa and perfect plasticity. Under increasing positive Z curvature, the outer surface yields at κᵧ = Y/(Ec) = 0.2/m. For κ ≥ κᵧ integrate the elastic core and two plastic regions separately.

```text
I = b (2c)³ / 12
M = b c² Y [1 − (κᵧ/κ)²/3]
κ_residual = κ − M/(E I)
```

At κ = 3.37 κᵧ the exact moment is 0.496972425 N m. Removing it leaves curvature 0.382805220/m, residual elastic energy 0.009784941 J/m and irreversible work 0.170673757 J/m. The following section calculation used uniform Y strips, each split along one diagonal with three integration points per triangle. Unloading used the original EI slope. The residual resultant was below 1e−11 N m.

| Strips | Moment error (N m) | Residual curvature error (1/m) |
| ---: | ---: | ---: |
| 2 | 9.91e−3 | 5.81e−3 |
| 8 | 5.76e−4 | 3.38e−4 |
| 32 | 1.57e−5 | 9.15e−6 |
| 64 | 1.39e−5 | 8.14e−6 |
| 128 | 9.91e−9 | 5.81e−9 |
| 256 | 9.91e−9 | 5.81e−9 |

The error depends strongly on how the quadrature points fall relative to the yield front. Two refinements can give the same result. Check multiple curvature levels before choosing a mesh.

## Project Chrono 10.0.0 measurements

An external single-threaded C++ client repeated all 1,182 numeric observations exactly on the same installation. The package and [tests](../../functions/tests/fiber-beam.test.ts) use no reference engine.

**Elastic section.** Call `ChElasticityCosseratMesh::ComputeStress` for six unit strain inputs and the three mixed inputs in the [section fixture](../../functions/tests/fixtures/chrono-fiber-sections.csv). Rectangles start at the low Y,Z corner, advance in positive Y and use the low-to-high diagonal. Young and shear moduli default to 62500 and 25000 Pa. Dimensions below are in metres.

| Case | Section |
| ---: | --- |
| 0 | Centered 0.16 by 0.08 rectangle |
| 1 | Case 0 translated by (+0.017,−0.023) |
| 2 | Case 0 split at Y=0, with (E,G) = (39000,32000) on the left and (86000,18000) on the right |
| 3 | Case 0, vertex i has E=39000+47000i/3 and G=32000−14000i/3 |
| 4 | Triangle at (−0.065,−0.032), (0.090,−0.050), (0.019,0.063) |
| 5 | Centered widths 0.16, 0.038, 0.128 on adjacent Z intervals with boundaries −0.04, −0.024, 0.039, 0.052 |

Across 45 samples of piecewise uniform sections the peak differences were 1.14e−13 N and 6.09e−15 N m. **Graded case 3 differs.** Interpolating vertex stresses gives measured native entries C₀₄ = 8.021333 and C₄₀ = 2.673778 N m. PhysJS interpolates moduli inside the triangle and returns 2.673778 N m for both. Across nine samples, peak differences reached 5.348 N and 0.06418 N m. An independent calculation integrated all 36 graded stiffness entries analytically. On each triangle of area A, the integral of three barycentric shape functions is 2A times the product of their multiplicity factorials divided by 5!. PhysJS agreed with those integrals within 2.28e−13 in SI.

**Material histories.** The native mesh model supplies elasticity. A separate external driver placed six unit-area `ChPlasticityCosseratLumped` axial histories at the three-point triangle stations of case 0. It assigned the area weight 0.0128/6 to each result. Use E=62500, Y=1000 Pa with either perfect plasticity or H=7500, B=3750 Pa. The [264 recorded calls](../../functions/tests/fixtures/chrono-fiber-yield.csv) give the 22-step strain cycle, coordinates and signed and accumulated histories for both laws. Use axial input e=ε+zκy−yκz and commit once per sample. Peak stress difference was below 9.10e−13 Pa and peak history difference below 5.56e−17. Integrating the recorded native stresses gave resultants within 4.45e−15 in SI. This checks the individual material laws and the integration separately.

**Transient motion.** Use cases 0, 1, 2 and 5 for the elastic section of the [implicit cantilever experiment](COUPLED_COSSERAT.md#implicit-motion), with one or two spans and degree 1, 2 or 3. All runs use independent `ChInertiaCosseratSimple` data of density 1.25 kg/m³, area 0.8 m², Iy=0.001 and Iz=0.002 m⁴. Keep the global force, local torque, integration settings and 36 steps of 2 ms from that experiment. The [trajectory fixture](../../functions/tests/fixtures/chrono-fiber-motion.csv) includes two of the 24 runs. Peak differences across all 864 states were as follows.

| Rotation and moment convention | Position (m) | Angle (rad) | Velocity (m/s) | Spin (rad/s) |
| --- | ---: | ---: | ---: | ---: |
| Span log and averaged moments | 2.65e−8 | 4.78e−7 | 9.39e−7 | 2.87e−5 |
| Cumulative and variational | 6.22e−8 | 1.78e−6 | 2.73e−6 | 1.65e−4 |

## Limits

The element admits finite rotations with plane cross sections and either engineering or Green axial strain. The axial material can yield. Transverse shear remains elastic. Torsion uses the unwarped polar response, which can overestimate stiffness for noncircular or thin open sections. There is no transverse shear stress reconstruction, local plate buckling, fracture or debonding between triangles. Disconnected regions share the same rigid section motion. The mass helper uses uniform density. The dynamic measurements cover elastic response. The plastic checks cover prescribed material cycles and analytical bending.
