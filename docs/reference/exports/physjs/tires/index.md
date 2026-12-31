[PhysJS Reference](../../index.md) / Tires

# Tires

<!-- BEGIN GENERATED (api-docs-gen) -->

51 public exports in category **Tires**.

| Export | Kind | Description |
| --- | --- | --- |
| [`applyShellTire`](applyShellTire.md) | function | Advance the carcass and queue its reactions before one world step of the same duration. |
| [`ChronoFialaModel`](ChronoFialaModel.md) | interface | Steady-state ChFialaTire convention. Keep separate from the regularized 'fiala' law, which has a grip disk and dimensionless rolling resista |
| [`chronoFialaNormalForce`](chronoFialaNormalForce.md) | function | Static vertical reaction in N. A carrier adds its tire damper separately. |
| [`createShellTire`](createShellTire.md) | function | Build a tire initially moving with its rim. The body supplies the bearing and drive. |
| [`estimateTMsimpleTire`](estimateTMsimpleTire.md) | function | Static estimate. Use radius and tire on the vehicle, and tireDamping (N s/m) on its physical suspension if present. |
| [`evaluateTire`](evaluateTire.md) | function | Evaluate one prescribed wheel state, using an initially relaxed tread. Transient PAC02 requires stepPac02Tire with both histories and a time |
| [`getShellTireState`](getShellTireState.md) | function | Detached numeric checkpoint. Save the world separately or use snapshotScenario. |
| [`loadFialaTireJson`](loadFialaTireJson.md) | function | Import a Chrono Vehicle FialaTire JSON file in SI units. Mass (kg) and principal inertia (kg m²) are tire-only, excluding the rim and carrie |
| [`loadPac02Tir`](loadPac02Tir.md) | function | Import a PAC2002 / MF_05 property file from text. Inspect ignored for unused section keys. Radius is metres and tireDamping N s/m. |
| [`Pac02Coefficient`](Pac02Coefficient.md) | type | *Unverified: no doc comment* |
| [`Pac02Model`](Pac02Model.md) | interface | *Unverified: no doc comment* |
| [`pac02NormalForce`](pac02NormalForce.md) | function | Static PAC02 vertical force, including an optional bottoming curve. |
| [`pac02RelaxationLengths`](pac02RelaxationLengths.md) | function | Native PAC02 length fits in metres. The supplied axle tilt is clipped to the fit limit in radians. Both lengths are zero off the ground. |
| [`Pac02TirOptions`](Pac02TirOptions.md) | interface | *Unverified: no doc comment* |
| [`Pac89Model`](Pac89Model.md) | interface | PAC89 uses kN, percent longitudinal slip and degrees inside its coefficient tables. Public tire inputs and results remain SI. |
| [`pac89NormalForce`](pac89NormalForce.md) | function | Evaluate the static PAC89 vertical force at a given deflection in metres. |
| [`sampleTireEnvelope`](sampleTireEnvelope.md) | function | Sample a 3D wheel's terrain envelope without applying forces or waking bodies. Sensors are always ignored. Optionally exclude the chassis an |
| [`sampleTireFourPoint`](sampleTireFourPoint.md) | function | Query the four-point disc model at a prescribed pose. Sensors and disabled geometry are excluded. No forces or wake-ups are applied. |
| [`sampleTireSinglePoint`](sampleTireSinglePoint.md) | function | Resolve a single-point disc contact at a prescribed pose, without applying loads. Sensors and disabled colliders are excluded from both terr |
| [`sampleTireTread`](sampleTireTread.md) | function | Sample all strips at a prescribed hub pose. The positive spin axis defines lateral offsets on both sides of the vehicle, including at nonzer |
| [`setShellTireState`](setShellTireState.md) | function | Restore all nodal positions, orientations and velocities atomically. |
| [`ShellSpindle`](ShellSpindle.md) | interface | One dynamic spindle and its shell. Positive torque acts about the rim's local +X. |
| [`ShellSpindleOptions`](ShellSpindleOptions.md) | interface | End-pose coupling controls. The shell and rigid solver keep their own tolerances. |
| [`ShellTire`](ShellTire.md) | interface | *Unverified: no doc comment* |
| [`ShellTireContact`](ShellTireContact.md) | interface | *Unverified: no doc comment* |
| [`ShellTireInput`](ShellTireInput.md) | interface | *Unverified: no doc comment* |
| [`ShellTireOptions`](ShellTireOptions.md) | interface | Isotropic toroidal shell in the rim frame. Local +X is the axle. |
| [`ShellTireState`](ShellTireState.md) | interface | World positions (xyz), material rotations (wxyz) and speeds (xyz, angular xyz), in node order. |
| [`stepPac02Tire`](stepPac02Tire.md) | function | One PAC02 exchange with longitudinal and lateral road-frame displacement memory in metres. For a transient tire, pass [0,0] as the fifth arg |
| [`stepPac89Tire`](stepPac89Tire.md) | function | One PAC89 step. Carry next as longitudinal and lateral road-frame displacements in metres, including during reverse and standstill. |
| [`stepShellTires`](stepShellTires.md) | function | Advance all mounted shells and the rigid world by one coupled interval. Tread loads use the entering geometry and velocities. The end pose o |
| [`stepTMeasyTire`](stepTMeasyTire.md) | function | Prescribed TMeasy wheel. Carry next into the next call as longitudinal and lateral tread displacement, in metres. The input is never modifie |
| [`stepTMsimpleTire`](stepTMsimpleTire.md) | function | One TMsimple tire update. Feed next back as the two tread displacements in metres. |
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
| [`tmeasyNormalForce`](tmeasyNormalForce.md) | function | Evaluate the TMeasy static vertical law in N, without suspension or damping. |
| [`TMsimpleCurve`](TMsimpleCurve.md) | interface | Each pair is measured at nominal load and twice nominal load, respectively. |
| [`TMsimpleEstimateOptions`](TMsimpleEstimateOptions.md) | interface | Estimate a TMsimple tire from its rated load and section dimensions. |
| [`TMsimpleModel`](TMsimpleModel.md) | interface | TMsimple derives the peak location from the initial slope and sliding limit. |
| [`tmsimpleNormalForce`](tmsimpleNormalForce.md) | function | Evaluate the TMsimple static vertical law in N at a given deflection in m. |

<!-- END GENERATED -->
