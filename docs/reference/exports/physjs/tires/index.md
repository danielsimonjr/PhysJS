[PhysJS Reference](../../index.md) / Tires

# Tires

<!-- BEGIN GENERATED (api-docs-gen) -->

51 public exports in category **Tires**.

| Export | Kind | Description |
| --- | --- | --- |
| [`applyShellTire`](applyShellTire.md) | function | `applyShellTire(world, tire, dt, input?)` advances a `ShellTire` carcass by one step `dt`, queues the carcass reaction force/torque onto a d |
| [`ChronoFialaModel`](ChronoFialaModel.md) | interface | Steady-state ChFialaTire convention. Keep separate from the regularized 'fiala' law, which has a grip disk and dimensionless rolling resista |
| [`chronoFialaNormalForce`](chronoFialaNormalForce.md) | function | `chronoFialaNormalForce(model, radius, deflection)` evaluates the static vertical reaction (N) of a `ChronoFialaModel` at radial compression |
| [`createShellTire`](createShellTire.md) | function | `createShellTire(world, rim, options)` builds a pressurized Reissner toroidal flexible shell tire (`ShellTire`) mounted on a 3-D `rim` body  |
| [`estimateTMsimpleTire`](estimateTMsimpleTire.md) | function | `estimateTMsimpleTire(options)` synthesizes a validated `TMsimpleModel`, unloaded wheel `radius` (m), and vertical `tireDamping` (N s/m) fro |
| [`evaluateTire`](evaluateTire.md) | function | `evaluateTire(tire, input)` evaluates steady-state contact-patch tire forces and moments (`TireForces`) for a single prescribed wheel operat |
| [`getShellTireState`](getShellTireState.md) | function | `getShellTireState(tire)` returns a validated detached numeric checkpoint `{ time, positions, rotations, velocities }` of a `ShellTire`'s no |
| [`loadFialaTireJson`](loadFialaTireJson.md) | function | `loadFialaTireJson(source)` parses a Chrono Vehicle `FialaTire` JSON string (stripping C/C++ `//` and `/* */` comments) into SI `{ radius, t |
| [`loadPac02Tir`](loadPac02Tir.md) | function | `loadPac02Tir(source, options?)` parses a PAC2002 / MF_05 `.tir` property file string into SI `{ radius, tire, tireDamping, ignored }`, conv |
| [`Pac02Coefficient`](Pac02Coefficient.md) | type | *Unverified: no doc comment* |
| [`Pac02Model`](Pac02Model.md) | interface | *Unverified: no doc comment* |
| [`pac02NormalForce`](pac02NormalForce.md) | function | `pac02NormalForce(model, radius, deflection)` evaluates the static vertical force (N) of a `Pac02Model` at radial deflection `deflection` (m |
| [`pac02RelaxationLengths`](pac02RelaxationLengths.md) | function | `pac02RelaxationLengths(tire, radius, normalLoad, camber?)` evaluates the native PAC2002 longitudinal and lateral relaxation length fits `{  |
| [`Pac02TirOptions`](Pac02TirOptions.md) | interface | *Unverified: no doc comment* |
| [`Pac89Model`](Pac89Model.md) | interface | PAC89 uses kN, percent longitudinal slip and degrees inside its coefficient tables. Public tire inputs and results remain SI. |
| [`pac89NormalForce`](pac89NormalForce.md) | function | `pac89NormalForce(model, radius, deflection)` evaluates the static vertical force (N) of a `Pac89Model` at radial deflection `deflection` (m |
| [`sampleTireEnvelope`](sampleTireEnvelope.md) | function | `sampleTireEnvelope(world, options, filter?)` samples the vertical terrain profile under a 3-D wheel disc and returns an equivalent circular |
| [`sampleTireFourPoint`](sampleTireFourPoint.md) | function | `sampleTireFourPoint(world, options, filter?)` queries the four-point disc terrain contact model (`forward`, `backward`, `positiveAxle`, `ne |
| [`sampleTireSinglePoint`](sampleTireSinglePoint.md) | function | `sampleTireSinglePoint(world, options, filter?)` queries single-point disc contact against a 3-D `+Y`-up world at a prescribed hub pose `{ c |
| [`sampleTireTread`](sampleTireTread.md) | function | `sampleTireTread(world, options, filter?)` samples `strips` equal-width parallel circular tire envelopes distributed across `width` along th |
| [`setShellTireState`](setShellTireState.md) | function | `setShellTireState(tire, state)` validates and atomically replaces all nodal `positions`, `rotations`, `velocities`, and `time` of a `ShellT |
| [`ShellSpindle`](ShellSpindle.md) | interface | One dynamic spindle and its shell. Positive torque acts about the rim's local +X. |
| [`ShellSpindleOptions`](ShellSpindleOptions.md) | interface | End-pose coupling controls. The shell and rigid solver keep their own tolerances. |
| [`ShellTire`](ShellTire.md) | interface | *Unverified: no doc comment* |
| [`ShellTireContact`](ShellTireContact.md) | interface | *Unverified: no doc comment* |
| [`ShellTireInput`](ShellTireInput.md) | interface | *Unverified: no doc comment* |
| [`ShellTireOptions`](ShellTireOptions.md) | interface | Isotropic toroidal shell in the rim frame. Local +X is the axle. |
| [`ShellTireState`](ShellTireState.md) | interface | World positions (xyz), material rotations (wxyz) and speeds (xyz, angular xyz), in node order. |
| [`stepPac02Tire`](stepPac02Tire.md) | function | `stepPac02Tire(tire, input, bristles, dt, previousSlip?)` advances a prescribed PAC2002 (`Pac02Model`) tire by one timestep `dt`, updating i |
| [`stepPac89Tire`](stepPac89Tire.md) | function | `stepPac89Tire(tire, input, bristles, dt)` advances a prescribed Pacejka 1989 (`Pac89Model`) tire by one timestep `dt`, updating its 2-compo |
| [`stepShellTires`](stepShellTires.md) | function | `stepShellTires(world, dt, batch, options?)` advances one or more dynamic `ShellSpindle` entries and the rigid `world` together over one cou |
| [`stepTMeasyTire`](stepTMeasyTire.md) | function | `stepTMeasyTire(tire, input, bristles, dt)` advances a prescribed `TMeasyModel` wheel by one timestep `dt`, updating its two-component elast |
| [`stepTMsimpleTire`](stepTMsimpleTire.md) | function | `stepTMsimpleTire(tire, input, bristles, dt)` advances a prescribed `TMsimpleModel` wheel by one timestep `dt`, updating its 2-component tre |
| [`TireEnvelopeContact`](TireEnvelopeContact.md) | interface | *Unverified: no doc comment* |
| [`TireEnvelopeOptions`](TireEnvelopeOptions.md) | interface | Prescribed disc in a world with +Y up. |
| [`TireForces`](TireForces.md) | interface | Forces returned by the tire model. |
| [`TireFourPointContact`](TireFourPointContact.md) | interface | *Unverified: no doc comment* |
| [`TireFourPointOptions`](TireFourPointOptions.md) | interface | *Unverified: no doc comment* |
| [`TireFourPointSample`](TireFourPointSample.md) | interface | One contributing projection. These are geometric samples, with no separate load. |
| [`TireInput`](TireInput.md) | interface | Operating conditions for a tire evaluation. |
| [`TireModel`](TireModel.md) | type | Model parameters for tire response. |
| [`TireSinglePointContact`](TireSinglePointContact.md) | interface | *Unverified: no doc comment* |
| [`TireTreadOptions`](TireTreadOptions.md) | interface | *Unverified: no doc comment* |
| [`TireTreadSample`](TireTreadSample.md) | interface | One geometrically loaded strip. Other strips are absent from the result. |
| [`TMeasyCurve`](TMeasyCurve.md) | interface | *Unverified: no doc comment* |
| [`TMeasyModel`](TMeasyModel.md) | interface | TMeasy uses specified slip locations for peak and full sliding. |
| [`tmeasyNormalForce`](tmeasyNormalForce.md) | function | `tmeasyNormalForce(model, radius, deflection)` evaluates the static vertical load law (N) of a `TMeasyModel` at radial compression `deflecti |
| [`TMsimpleCurve`](TMsimpleCurve.md) | interface | Each pair is measured at nominal load and twice nominal load, respectively. |
| [`TMsimpleEstimateOptions`](TMsimpleEstimateOptions.md) | interface | Estimate a TMsimple tire from its rated load and section dimensions. |
| [`TMsimpleModel`](TMsimpleModel.md) | interface | TMsimple derives the peak location from the initial slope and sliding limit. |
| [`tmsimpleNormalForce`](tmsimpleNormalForce.md) | function | `tmsimpleNormalForce(model, radius, deflection)` evaluates the static vertical load law (N) of a `TMsimpleModel` at radial deflection `defle |

<!-- END GENERATED -->
