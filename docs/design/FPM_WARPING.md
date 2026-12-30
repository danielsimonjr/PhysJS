# Restrained warping in coupled sections

An axial force can twist a coupled spar. A rigid diaphragm at the root can suppress part of that twist by restraining axial warping. Use an `FpmWarpingElement` to compute this interaction for a straight member with general six-channel stiffness and eccentric line inertia.

Run [the cantilever example](../../examples/fpm-warping.ts) with `bun examples/fpm-warping.ts` after building. It applies 0.7 N in tension along a 1 m beam. Both supports fix all six rigid coordinates. Only the diaphragm fixes the seventh coordinate, the derivative of twist with respect to length. With free warping at both ends, the tip twists by 0.038889 rad. With the diaphragm the twist falls to about 0.02325 rad and the root carries a bimoment of 0.01126 N m².

## Modeling

Use `WarpingFrameInput` with `createWarpingFrame` or `createSparseWarpingFrame`. Its `elements` may contain either ordinary `WarpingBeamElement` members or fully populated matrix (FPM) members. Existing `WarpingFrameOptions` remain valid. Both `warping-frame` and `sparse-warping-frame` version 1 scenarios accept the mixed input through JSON and YAML. The existing [warping frame](WARPING_FRAMES.md) APIs solve statics, modes, backward Euler and implicit midpoint dynamics.

For each FPM member supply `nodes`, `up`, `rigidityMatrix` and `massMatrix` as in [FPM beams](FPM_BEAMS.md). The matrices act on the node line. Supply the following additional properties.

| Field | Meaning |
| --- | --- |
| `young` | Young's modulus E in Pa for the axial warping strain |
| `warpingConstant` | Positive normalized sectorial second moment Cw in m⁶ |
| `warpingMass` | Sectorial line inertia in kg m³. Supply zero to omit the axial warping inertia |
| `endSection` | Optional replacement stiffness and/or inertia matrix at B, interpolated entry by entry |
| `formulation` | Optional `'equilibrated'`. This element always enforces five resultant equilibrium equations for a prescribed twist field |

Use the same normalized sectorial coordinate ω on connected members. By default E, Cw and warping mass are constant within each member. Use [endWarping](WARPING_TAPER.md) to vary the sectorial properties and amplitude. These values describe the additional mode. The six ordinary modes use the supplied matrices directly. Include all offsets and axis rotations in those matrices. A distinct shear center need not exist for a general coupled section, so the torque and the fields named `shearCenterTorque` and `equilibratedTorque` are all referenced to the node line.

[Line loads](WARPING_OFFSETS.md) work with these members, including changing them via `setWarpingFrameLoads`. Distributed force and torque work through the coupled interpolated motion of the section. A distributed bimoment density p acts on the twist derivative. Gravity uses the same consistent mass matrix as the dynamic solve. Linear interpolation of the first mass moments handles a changing centroid. Use the nodal `reaction` for support loads, including inertia and damping. The seventh component is the reaction bimoment in N m².

## Coupled interpolation

Write θ for twist and r = θ′ for its rate of change along X. Interpolate θ with a cubic Hermite polynomial through θ and r at both ends. In the local matrix C, take A as the block for all modes except twist and c as its column coupling to twist. Let D be the torsion diagonal C₃₃ with zero-based indices. The remaining five strains e and their conjugate resultants s satisfy

```text
s = A e + c r
Tsection = cᵀ e + D r
```

For the displacement interpolation, take s(x) = T(x) f, where f is the five-component end force and bending moment at B and T transports it to a cut. Let d be the five relative end displacements after removing rigid motion at A. The element solves

```text
F f = d + ∫ Tᵀ A⁻¹ c r dx
F = ∫ Tᵀ A⁻¹ T dx
e = A⁻¹ (T f − c r)
```

An additional virtual load at each cut integrates e into displacements and rotations there. This lets a varying twist gradient change the axial and transverse deformation between nodes. For pure extension–twist coupling, u′ = (N − c r)/EA. Even a single element can therefore represent a varying axial strain at constant axial force.

The elastic energy density is ½(εᵀ C ε + H θ″²), where ε contains all six strains and H = E Cw. Inertia uses the same interpolated section velocities and the extra `warpingMass` term on the time derivative of r. The integration uses eight Gauss points per interval with the same stiffness variation bounds as the ordinary equilibrated FPM law.

At a cut, `warpingFrameSection` reports the local constitutive result `saintVenantTorque` = Tsection, `bimoment` = H θ″ and `warpingTorque` = −H θ‴. Their sum for torque is `moment[0]`. The separate `equilibrated` fields integrate static balance from the left end actions. This includes force eccentricity, varying gravity moments, torque density q and bimoment density p. For total torque T and bimoment B,

```text
(T − p)′ = −q
B′ = (D − cᵀ A⁻¹ c) r + cᵀ A⁻¹ s − T
```

The load-corrected force and bending resultants s are essential for the second equation. At B the natural nodal torque is T − p. During motion, static recovery omits distributed inertia. The sectorial stress `warpingStress` = −E ω θ″ is only the contribution from warping.

## Validation against Project Chrono 10.0.0

Chrono's two-node tapered FPM element has six coordinates per node. The [18 controls](../../functions/tests/fixtures/chrono-fpm-warping.csv) separate direct measurements of free torsion from an equivalent restrained operator based on other native measurements. They cover one element along X, Y up, length 1/n m for n = 1, 2, 4, 8, 16, 32. The diagonal rigidities are [800, 12, 8, 2, 1.2, 1] with symmetric extension–twist coupling c = −32, 12 or 30. The inertia diagonal is [1, 1, 1, 0.016, 0.006, 0.010].

**Free warping.** Apply 0.7 N and 0.018 N m in X to a clamped `ChElementBeamTaperedTimoshenkoFPM`. Disable corotation and geometric stiffness, set both endpoint matrices equal and solve statics with zero gravity and sparse LU. PhysJS fixes the six coordinates at A and leaves both end warping slopes free. Peak differences were 7.33 × 10⁻¹⁷ m and 9.52 × 10⁻¹⁶ rad.

**Restrained operator.** Completing the square in the energy gives an axial coordinate U = u + α θ, with α = c/800, and a reduced torsional stiffness S = 2 − c α. A separate `ChElementBeamEuler` with EA = 800, EIzz = H = 0.12 and tensile prestrain S/800 provides the geometric transverse stiffness ∫(S θ′² + H θ″²) dx. Measure the axial and transverse blocks of its global tangent at indices [0, 1, 5, 6, 7, 11], then apply the congruence mapping each [u, θ, θ′] to [U, θ, θ′]. Use the measured native axial, bending and rotation shapes to integrate ∫(u² + 0.016 θ² + 0.0004 θ′²) dx with four Gauss points and u = U − α θ. Peak relative maximum-entry stiffness difference was 5.69 × 10⁻¹⁶, and peak absolute inertia difference was 1.67 × 10⁻¹⁶.

**Restrained solves.** A separate Python Cholesky calculation assembles these measured operators over 1 m with all root coordinates fixed. Apply the previous force and torque plus −0.002 N m² at B. The 18 static solutions agree with both PhysJS solvers to 5.38 × 10⁻¹³ rad in twist. For dynamics through n = 8, apply the loads for six 2 ms steps and release through step 24. Across the 144 samples of both time integrators, the largest twist differences were 2.31 × 10⁻¹⁶ rad dense and 8.93 × 10⁻¹¹ rad sparse. The [test fixture](../../functions/tests/fixtures/chrono-fpm-warping-response.csv) retains the two-element histories for both signs of coupling. These transient controls solve equivalent equations on measured matrices.

For a closed-form check set k = √(S/H), effective torque P = 0.018 − 0.7 α, and tip bimoment b = −0.002. The exact twist at one metre is (P/S)(1 − tanh(k)/k) + (b/S)(1 − sech(k)). Peak tip error falls from 2.94 × 10⁻⁴ rad for one element to 5.41 × 10⁻¹⁰ rad for 32 elements.

### Independent tapered check

The [regression test](../../functions/tests/fpm-warping.test.ts) uses all 21 independent entries of a [varying stiffness and eccentric inertia](../../functions/tests/fixtures/fpm-model.ts). A 1 m cantilever has all seven root coordinates fixed and tip actions [0.5, −0.04, 0.01, 0.017, 0.015, −0.012, −0.002]. One control additionally includes gravity [0.13, −0.07, 0.02], linear force density from [0.4, −0.03, 0.02] to [−0.1, 0.04, 0.07] at offsets [0.03, −0.01] and ω = 0.004, torque densities [0.011, −0.009] and bimoment densities [−0.003, 0.003].

An [independent shooting solution](../../functions/tests/fixtures/fpm-warping-shooting.csv) computes the five equilibrium resultants and total torque directly from the tip actions and loads. Integrate the six coordinates, r and B with r′ = B/H and B′ = Tsection − T. Shoot with root B = 0 and 1 and combine the two solutions linearly to enforce the specified tip B. Doubling fourth-order Runge–Kutta integration from 512 to 1,024 intervals changed the reference values by less than 6.2 × 10⁻¹⁴.

| Elements | Largest tip twist difference (rad) | Largest root bimoment difference (N m²) |
| ---: | ---: | ---: |
| 2 | 1.48 × 10⁻⁵ | 2.18 × 10⁻⁵ |
| 4 | 1.34 × 10⁻⁶ | 2.09 × 10⁻⁶ |
| 8 | 9.25 × 10⁻⁸ | 1.47 × 10⁻⁷ |
| 16 | 5.95 × 10⁻⁹ | 9.48 × 10⁻⁹ |

Use small displacements, rotations and strains. This model assumes independent normalized sectorial strain and inertia, with no additional seventh-row constitutive couplings, section distortion, plastic flow or varying warping function. A compatible section normalization and member orientation must be maintained at shared nodes. The ordinary FPM `'chrono-10'` interpolation and directional damping factors are unavailable here. The frame-wide mass-proportional damping remains available.
