# Eccentric loading of open sections

A channel bends under a transverse force through its shear center. Moving that force out to a flange also twists the channel. If the support restrains warping, the resulting bimoment creates axial stress in the flanges. A separate offset of the mass center couples bending and twist during vibration.

Run `bun examples/warping-offset.ts` after building. The [example](../../examples/warping-offset.ts) applies 400 N/m downwards to a two-metre steel channel with both twist and warping fixed at the root. The node line follows the web. The ten-element solution gives these results with no gravity.

| Force location | Z from web (mm) | Tip twist (mrad) | Root torque about shear center (N m) |
| --- | ---: | ---: | ---: |
| Shear center | −21.176 | 0.000 | 0.000 |
| Elastic center | 13.333 | 27.632 | 27.608 |
| Flange tip | 60.000 | 64.999 | 64.941 |

Releasing the flange load leaves 63.929 mrad of twist after 2 ms of undamped motion with 0.1 ms midpoint steps. The example uses thin-wall estimates for the section properties and effective shear areas. Refine the mesh near restraints for local stresses.

## Supplying the offsets

Use [warping frames](WARPING_FRAMES.md) with dense or sparse assembly. Every offset is a signed pair in metres along local Y and Z, **measured from the node line**. The pairs remain in member axes even if elastic and mass axes rotate. Each defaults to zero.

| Member property | Meaning |
| --- | --- |
| `elasticCenter` | C, the axial and bending reference. Specifying C requires `shearRigidity`. |
| `shearCenter` | S, the transverse reference and pole for twist. |
| `massCenter` | M, the translational inertia and gravity location. `massInertia` and `massProduct` are centroidal. |
| `loadCenter` | P, the location of the applied line force. |

The following is a complete version 1 YAML example. The same fields work in JSON. Use `type: warping-frame` for dense assembly.

```yaml
version: 1
type: sparse-warping-frame
options:
  nodes:
    - position: [0, 0, 0]
      fixed: [true, true, true, true, true, true, true]
    - position: [1, 0, 0]
  gravity: [0.5, -2, 1]
  elements:
    - nodes: [0, 1]
      up: [0, 1, 0]
      young: 1000
      shear: 400
      density: 1.25
      area: 0.8
      iy: 0.001
      iz: 0.002
      torsion: 0.003
      warpingConstant: 0.00025
      shearRigidity: [8, 12]
      elasticCenter: [0.012, -0.018]
      shearCenter: [-0.01, 0.02]
      massCenter: [0.03, -0.02]
      loadCenter: [-0.025, 0.045]
      forceDensity: [[0.03, -0.04, 0.02], [-0.01, 0.01, 0.035]]
      torqueDensity: [0.003, -0.002]
      bimomentDensity: [0.002, 0.004]
```

This numerical control uses low stiffnesses to expose the couplings. Its large static displacement (−0.2522 m along Y) tests the linear equations. For a physical design, check small-rotation validity or use a geometrically nonlinear model.

Each force triple gives local (fx, fy, fz) in N/m at the corresponding end. All three components vary linearly. Torque and generalized bimoment densities act in addition to the contributions of the force. For example, if the force acts at a known signed sectorial coordinate ω in m², set `loadSectorialCoordinate` to ω. The resulting bimoment density includes −ω fx. Its default is zero. The geometry of the section determines ω, so offsets alone cannot supply it.

Use `setWarpingFrameLoads(frame, index, loads)` between solves to replace the entire applied distribution on one member. The `WarpingLineLoads` type includes the five load fields above. Omitted fields become zero. The setter validates before changing the assembled loads and the distribution used for section recovery. A call with `{}` retains gravity, nodal loads and the current motion. Solve or step again to update reactions. Treat edits to `frame.load` as nodal changes. Overwriting the entire buffer also overwrites equivalent span loads and gravity.

## Kinematics and resultants

Let u, v, w be translations on the node line, θ the twist and β, γ rotations about Y and Z. The longitudinal field follows C and the two transverse fields follow S. The axial warping displacement at sectorial coordinate ω is −ω θ′. A point R with offsets (y,z) has the following displacements.

```text
uC = u + Cz β − Cy γ
vS = v − Sz θ
wS = w + Sy θ

uR = uC + (z − Cz) β − (y − Cy) γ − ω θ′
vR = vS − (z − Sz) θ
wR = wS + (y − Sy) θ
```

For the applied force, evaluate these fields at P and integrate f · δuP. For the mass, use M with ω = 0. The kinetic energy includes ½ ρA times the squared speed at M, centroidal rotational energy, and ½ Iw times the squared time derivative of θ′, all integrated over the span. Consequently the polar line inertia about S includes ρA |M − S|². The cross terms couple transverse velocities to angular velocity. Four Gauss points integrate the cubic twist and uniform-section velocity products exactly in real arithmetic. Gravity is the consistent mass matrix times the vector of translational accelerations.

`warpingFrameSection` gives displacements, strains, forces and moments at the node line. For the force resultant Q, `moment[0]` equals `shearCenterTorque` + Sy Qz − Sz Qy. The strain-derived fields reflect the finite element interpolation. For static cuts, use `equilibratedForce`, `equilibratedMoment`, `equilibratedTorque` about S and `equilibratedBimoment`. These integrate the known span forces, moments and weight from the left end actions. The torque about S obeys (T − p)′ = −q where

```text
q = torqueDensity + (P − S) × f + (M − S) × (ρA g)
p = bimomentDensity − ω fx
```

Here × denotes the X component of the cross product and g is in local axes. The generalized end torque at B includes the subtraction of p(B). Static cut recovery omits distributed inertia and damping. In dynamic analysis use the assembled reactions for support loads.

## Independent checks

For a cantilever clamped against warping, a uniform torque density q and no applied end torque or bimoment give the closed-form tip twist below. With k = √(GJ / ECw), the twist rate r solves GJ r − ECw r″ = q(L − x), r(0) = r′(L) = 0.

```text
θ(L) = q / (GJ) [L²/2 − L tanh(kL)/k + (1 − sech(kL))/k²].
```

The [tests](../../functions/tests/warping-offset.test.ts) use the YAML section and gravity above with a constant force density (0.025, 0.04, −0.015) N/m at the same P. Both additional densities are zero. They check the force and moment balance at every sampled cut, the effect of moving the node line, kinetic energy under spin, load updates and transient solutions. The resulting q = −0.040775 N m/m gives an exact tip twist of −0.007378761834 rad. The absolute error drops from 6.52 × 10⁻⁸ rad at eight elements to 4.10 × 10⁻⁹ rad at sixteen.

### Project Chrono 10.0.0

The [36 raw controls](../../functions/tests/fixtures/chrono-warping-offset.csv) use one X-aligned `ChElementBeamTaperedTimoshenko` per case, with equal end sections, identity rotations and lengths 1, 0.25 and 0.125 m. Use the section above, zero damping, consistent mass, `SetMainInertiasInMassReference` with 0.00125 and 0.0025 kg m, and zero artificial inertia. Disable geometric stiffness, corotation and automatic gravity. Extract local stiffness with `GetKRMmatricesLocal`, consistent mass with `ComputeKRMmatricesGlobal` and gravity separately with `ComputeGravityForces`. The CSV stores both matrices in row-major order. Apply tip force (0.03, −0.01, 0.007) N and moment (0.004, −0.003, 0.002) N m to a cantilever and use sparse LU and `DoStaticLinear`.

The native member has six coordinates per node. For the direct static comparison leave both PhysJS warping slopes free. For matrix comparisons set `warpingMass` to zero and restrict both slopes to (θB − θA)/L by congruence. The table records the intended C, S and M in PhysJS coordinates. Codes 0–9 and 11 give Chrono **S − C** as its shear offset. For those 33 rows the peak absolute stiffness entry difference was 1.82 × 10⁻¹² or less and the peak tip translation or rotation difference was below 10⁻¹⁶ in SI units. Code 10 deliberately passes S directly to Chrono. For the one-metre member with all three offsets in the YAML example the twist then changes from 0.003225 to 0.003305 rad.

**Consistent inertia differs with offsets.** Centered mass and gravity entries agreed within 7 × 10⁻¹⁶. With offsets the largest absolute differences were 0.005 in the mass entries and 0.005072 in the gravity entries to six significant figures. For the one-metre case above the weight per metre is (0.5, −2, 1) N/m. Its total torque about X should be 0.03 × 1 − (−0.02) × (−2) = −0.01 N m. The sum of the two native gravity torque entries was −0.0013333333 N m. PhysJS retains the torque from the specified mass center and verifies that invariant for all 36 cases.

**Restrained controls use independent integration.** For each length, sample the centered native `ShapeFunctionsTimoshenko` matrix and the [native Euler bending shapes](WARPING_FRAMES.md#project-chrono-1000-controls) at four Gauss points. Use the axial and transverse rows for C and S and the Euler deflection and rotation rows for θ and θ′. Transform the centered native stiffness without its original twist terms. Add the Vlasov energy, integrate the kinetic energy at M and the work at P using the fields above. An independent Python calculation gives the [selected 14-coordinate operators](../../functions/tests/fixtures/warping-offset-operators.csv). The K, M, gravity and applied-load blocks have 196, 196, 14 and 14 entries. Over all 36 cases the respective peak absolute differences were below 1.83 × 10⁻¹², 5.01 × 10⁻¹⁶, 6.94 × 10⁻¹⁶ and 2.43 × 10⁻¹⁷.

On one-metre meshes of 1, 4 and 8 elements, clamp all seven root coordinates and interpolate the example densities over the whole span. Solve statics and separately start from rest. Keep the forces including gravity for six 2 ms steps and remove all forces through step 40. A displacement-form Cholesky solve with trapezoidal integration supplies [reference tip states](../../functions/tests/fixtures/warping-offset-trajectory.csv). Step 0 denotes statics. Dynamic samples are at steps 1, 6, 10 and 40. The checked-in subset covers the four-element, signed offset cases 7 and 8.

| Solver | States | Peak tip coordinate difference | Peak tip rate difference |
| --- | ---: | ---: | ---: |
| Dense midpoint | 180 | 3.64 × 10⁻¹⁵ | 1.03 × 10⁻¹³ |
| Sparse midpoint | 180 | 1.96 × 10⁻¹¹ | 3.93 × 10⁻⁹ |

The bounds use SI values across translations, rotations and twist rates per metre. The sparse controls use relative tolerance 10⁻¹⁰, absolute tolerance 10⁻¹³ and a 1,500-iteration limit. These comparisons test a derived seven-coordinate model. Direct native results cover the six-coordinate beam only.

## Limits

Use small rotations, small strains and straight prismatic members. The sectorial function needs zero mean and first moments under both stiffness and mass weighting to isolate the axial warping energy. The model accepts independent equivalent properties satisfying that assumption. It does not determine a sectorial function or include warping coupling from a nonuniform material distribution. Shear and mass center offsets activate centroidal rotary inertia. Omitting `shearRigidity` gives the shear-rigid limit when `elasticCenter` is also omitted. Taper, follower loads, local flange distortion and nonlinear warping remain outside this element.
