[PhysJS Reference](../../index.md) / Hydraulics

# Hydraulics

<!-- BEGIN GENERATED (api-docs-gen) -->

41 public exports in category **Hydraulics**.

| Export | Kind | Description |
| --- | --- | --- |
| [`applyHydraulicActuator`](applyHydraulicActuator.md) | function | `applyHydraulicActuator(world, attachment, options, state, command, dt)` samples the actuator pins via `getHydraulicMotion`, steps the cylin |
| [`darcyFrictionFactor`](darcyFrictionFactor.md) | function | Darcy-Weisbach friction factor for pipe flow: exact Hagen-Poiseuille (64/Re) for Re <= 2300, Haaland explicit Colebrook-White approximation  |
| [`effectiveBulkModulus`](effectiveBulkModulus.md) | function | Effective bulk modulus of hydraulic oil with entrained air and vapor cavitation (Cho-Merritt mixture law with a smooth C1 transition from th |
| [`effectiveViscosity`](effectiveViscosity.md) | function | Temperature-dependent dynamic viscosity mu(T) = max(minViscosity, mu0 * exp(-beta * (T - Tref))). |
| [`getHydraulicMotion`](getHydraulicMotion.md) | function | `getHydraulicMotion(world, attachment)` samples the world-space pin positions, unit bore axis from pin A to pin B, signed stroke (m) relativ |
| [`HydraulicAttachment`](HydraulicAttachment.md) | interface | Bodies and local anchors at the ends of a hydraulic actuator. |
| [`HydraulicCavitationOptions`](HydraulicCavitationOptions.md) | interface | Cavitation and entrained-air bulk-modulus model (Cho-Merritt mixture law). All pressures of a circuit that uses this model are absolute. |
| [`HydraulicCircuit`](HydraulicCircuit.md) | interface | One cylinder with prescribed motion for stepHydraulicNetwork. |
| [`HydraulicDrive`](HydraulicDrive.md) | interface | Actuator attachment and control inputs for a coupled step. |
| [`HydraulicHoseOptions`](HydraulicHoseOptions.md) | interface | Uniform line. Effective bulk modulus includes the wall compliance. |
| [`hydraulicHoseProperties`](hydraulicHoseProperties.md) | function | `hydraulicHoseProperties(options)` computes the lumped acoustic and section parameters of a uniform hydraulic delivery hose: wave speed, cha |
| [`HydraulicHoseReport`](HydraulicHoseReport.md) | interface | *Unverified: no doc comment* |
| [`HydraulicHoseState`](HydraulicHoseState.md) | interface | Restart buffers ordered from metering inlet to the delivery rail. |
| [`HydraulicLink`](HydraulicLink.md) | interface | A bidirectional restriction. Positive flow goes from A to B. Use zero-based drive indices, or hydraulic IDs in a scenario. |
| [`HydraulicLinkReport`](HydraulicLinkReport.md) | interface | *Unverified: no doc comment* |
| [`HydraulicMachine`](HydraulicMachine.md) | interface | Mechanical port for stepHydraulicWorld. |
| [`HydraulicMachineMotion`](HydraulicMachineMotion.md) | interface | Prescribed shaft motion for stepHydraulicNetwork. |
| [`HydraulicMachineOptions`](HydraulicMachineOptions.md) | interface | Reversible pump/motor. The rotating bodies supply all inertia. |
| [`HydraulicMachineReport`](HydraulicMachineReport.md) | interface | *Unverified: no doc comment* |
| [`hydraulicMachineResponse`](hydraulicMachineResponse.md) | function | `hydraulicMachineResponse(options, speed, pressureDrop)` computes the steady-state flow, internal leakage, shaft reaction torque, and power  |
| [`HydraulicMotion`](HydraulicMotion.md) | interface | Actuator extension, extension rate and valve command. |
| [`HydraulicOptions`](HydraulicOptions.md) | interface | Fluid, chamber and valve parameters for a hydraulic actuator. |
| [`HydraulicRail`](HydraulicRail.md) | interface | Configuration and initial state of a common supply line. |
| [`HydraulicRailDrive`](HydraulicRailDrive.md) | interface | Direct calls take the same signed valve command as each actuator. |
| [`HydraulicRailOptions`](HydraulicRailOptions.md) | interface | The inlet spool selects source, hold or return. Cylinder options specify the common source and return pressures. |
| [`HydraulicRailReport`](HydraulicRailReport.md) | interface | Effective flow and power at final pressure. When the inlet integrates valve exposure, these values account for the open fraction of the step |
| [`HydraulicRailState`](HydraulicRailState.md) | interface | *Unverified: no doc comment* |
| [`HydraulicReliefValve`](HydraulicReliefValve.md) | interface | One-way spring relief to the tank, linear above the cracking threshold. |
| [`hydraulicResponse`](hydraulicResponse.md) | function | `hydraulicResponse(options, state, motion)` evaluates the instantaneous axial force, cushion force, valve flows, chamber pressure rates, rel |
| [`HydraulicSolveOptions`](HydraulicSolveOptions.md) | interface | Convergence controls for the coupled hydraulic solve. |
| [`HydraulicState`](HydraulicState.md) | interface | Plain restart data. The optional third pressure belongs to the throttle hose. |
| [`HydraulicThermalOptions`](HydraulicThermalOptions.md) | interface | Lumped fluid thermal balance and optional viscosity-temperature feedback. |
| [`HydraulicThermalReport`](HydraulicThermalReport.md) | interface | End-of-step fluid thermal telemetry. |
| [`HydraulicThermalState`](HydraulicThermalState.md) | interface | Restartable lumped fluid thermal state. |
| [`ScenarioHydraulicMachine`](ScenarioHydraulicMachine.md) | interface | A machine bound to a named rotary joint in a scenario. |
| [`ScenarioHydraulicSolveOptions`](ScenarioHydraulicSolveOptions.md) | interface | *Unverified: no doc comment* |
| [`stepHydraulicActuator`](stepHydraulicActuator.md) | function | `stepHydraulicActuator(options, state, motion, dt)` advances a single hydraulic cylinder's valve spool and chamber pressures by one implicit |
| [`stepHydraulicNetwork`](stepHydraulicNetwork.md) | function | `stepHydraulicNetwork(cylinders, links, dt, rail?, machines?)` solves a simultaneous implicit backward-Euler step over a network of hydrauli |
| [`stepHydraulicThermal`](stepHydraulicThermal.md) | function | Backward Euler update of lumped circuit oil temperature with exact discrete first-law conservation. |
| [`stepHydraulicWorld`](stepHydraulicWorld.md) | function | `stepHydraulicWorld(world, drives, dt, options?)` advances hydraulic cylinders, optional passive links, optional common supply rail, optiona |
| [`stepScenarioHydraulics`](stepScenarioHydraulics.md) | function | `stepScenarioHydraulics(scene, commands, dt, options?)` advances all named hydraulic cylinders, links, supply rail, and rotary machines of a |

<!-- END GENERATED -->
