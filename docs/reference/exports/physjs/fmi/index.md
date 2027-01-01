[PhysJS Reference](../../index.md) / FMI

# FMI

<!-- BEGIN GENERATED (api-docs-gen) -->

75 public exports in category **FMI**.

| Export | Kind | Description |
| --- | --- | --- |
| [`chronoFmiFrameValues`](chronoFmiFrameValues.md) | function | `chronoFmiFrameValues(name, frame)` packs a 3-D Chrono `ChFrame` (position and rotation) or `ChFrameMoving` (adding linear and angular veloc |
| [`chronoFmiQuaternion`](chronoFmiQuaternion.md) | function | `chronoFmiQuaternion(name)` returns the four scalar FMI variable names `['<name>.e0', '<name>.e1', '<name>.e2', '<name>.e3']` for a Chrono ` |
| [`chronoFmiVector`](chronoFmiVector.md) | function | `chronoFmiVector(name)` returns the three scalar FMI variable names `['<name>.x', '<name>.y', '<name>.z']` for a Chrono `ChVector3d` port. |
| [`exportFmi3ModelExchange`](exportFmi3ModelExchange.md) | function | `exportFmi3ModelExchange(scenario, options)` compiles smooth, independent rigid bodies and reduced tree mechanisms into a host-owned FMI 3.0 |
| [`exportFmi3Scenario`](exportFmi3Scenario.md) | function | `exportFmi3Scenario(scenario, options)` compiles a rigid, reduced-multibody, or subsystem (vehicle, controller, hydraulic, hydraulic-rail, s |
| [`Fmi2Component`](Fmi2Component.md) | interface | Host accessors throw on failed getters. Calls use the FMI 2 C scalar types. |
| [`Fmi2Description`](Fmi2Description.md) | interface | *Unverified: no doc comment* |
| [`Fmi2Instance`](Fmi2Instance.md) | interface | *Unverified: no doc comment* |
| [`Fmi2Mode`](Fmi2Mode.md) | type | *Unverified: no doc comment* |
| [`Fmi2ModelExchange`](Fmi2ModelExchange.md) | interface | *Unverified: no doc comment* |
| [`Fmi3Activation`](Fmi3Activation.md) | interface | *Unverified: no doc comment* |
| [`Fmi3Array`](Fmi3Array.md) | type | Arrays are flat, with the last dimension varying fastest. |
| [`Fmi3Axis`](Fmi3Axis.md) | type | y = scale * x + offset. A null axis is unconnected. |
| [`Fmi3BodyPort`](Fmi3BodyPort.md) | interface | *Unverified: no doc comment* |
| [`Fmi3Checkpoint`](Fmi3Checkpoint.md) | interface | *Unverified: no doc comment* |
| [`Fmi3Clock`](Fmi3Clock.md) | interface | *Unverified: no doc comment* |
| [`Fmi3Component`](Fmi3Component.md) | interface | *Unverified: no doc comment* |
| [`Fmi3ControllerPort`](Fmi3ControllerPort.md) | interface | Expose a named wheeled, tracked or ray vehicle controller over FMI 3. |
| [`Fmi3CoSimulationSettings`](Fmi3CoSimulationSettings.md) | interface | *Unverified: no doc comment* |
| [`Fmi3Coupling`](Fmi3Coupling.md) | interface | *Unverified: no doc comment* |
| [`Fmi3Description`](Fmi3Description.md) | interface | *Unverified: no doc comment* |
| [`Fmi3ExchangeDescription`](Fmi3ExchangeDescription.md) | interface | *Unverified: no doc comment* |
| [`Fmi3Experiment`](Fmi3Experiment.md) | interface | *Unverified: no doc comment* |
| [`Fmi3ExportOptions`](Fmi3ExportOptions.md) | interface | *Unverified: no doc comment* |
| [`Fmi3ExportPort`](Fmi3ExportPort.md) | interface | A named, body-fixed observation frame with an optional applied wrench. |
| [`Fmi3FluidPort`](Fmi3FluidPort.md) | interface | Expose the scenario's SPH fluid coupling and rigid boundary reactions over FMI 3. |
| [`Fmi3HydraulicPort`](Fmi3HydraulicPort.md) | interface | Expose a named hydraulic cylinder actuator over FMI 3. |
| [`Fmi3HydraulicRailPort`](Fmi3HydraulicRailPort.md) | interface | Expose the scenario's shared hydraulic rail and rotary machines over FMI 3. |
| [`Fmi3Instance`](Fmi3Instance.md) | interface | Synchronous Reference FMUs co-simulation WIT binding. |
| [`Fmi3IntermediateBinding`](Fmi3IntermediateBinding.md) | interface | Binding contract. Keep the callback synchronous and propagate any error after leaving native code. |
| [`Fmi3IntermediatePoint`](Fmi3IntermediatePoint.md) | interface | Data supplied by the FMU while it is in Intermediate Update Mode. |
| [`fmi3IntermediateReferences`](fmi3IntermediateReferences.md) | function | `fmi3IntermediateReferences(model, names)` validates and returns the `Uint32Array` of FMI 3 value references for the named intermediate-upda |
| [`Fmi3IntermediateResponse`](Fmi3IntermediateResponse.md) | interface | *Unverified: no doc comment* |
| [`Fmi3IntermediateSample`](Fmi3IntermediateSample.md) | interface | *Unverified: no doc comment* |
| [`Fmi3IntermediateUpdate`](Fmi3IntermediateUpdate.md) | type | *Unverified: no doc comment* |
| [`Fmi3Interval`](Fmi3Interval.md) | interface | *Unverified: no doc comment* |
| [`Fmi3LinkPort`](Fmi3LinkPort.md) | interface | A marker relative to the principal frame at a reduced link's centre of mass. |
| [`Fmi3ModelExchange`](Fmi3ModelExchange.md) | interface | FMI 3 Model Exchange functions, using the Reference FMU WIT names. |
| [`Fmi3Port`](Fmi3Port.md) | type | Connect a complete rank-one variable using a shared scale and offset. |
| [`Fmi3ScheduleDescription`](Fmi3ScheduleDescription.md) | interface | *Unverified: no doc comment* |
| [`Fmi3ScheduledExecution`](Fmi3ScheduledExecution.md) | interface | A serial host forwards clockUpdate from inside activateModelPartition. |
| [`Fmi3ScheduledSession`](Fmi3ScheduledSession.md) | type | *Unverified: no doc comment* |
| [`Fmi3ScheduleSettings`](Fmi3ScheduleSettings.md) | interface | *Unverified: no doc comment* |
| [`Fmi3Session`](Fmi3Session.md) | type | *Unverified: no doc comment* |
| [`Fmi3SoftBodyPort`](Fmi3SoftBodyPort.md) | interface | Expose a named deformable soft body's aggregate centre-of-mass kinematics over FMI 3. |
| [`Fmi3SoilPort`](Fmi3SoilPort.md) | interface | Expose a named SCM soil grid, its footprints and optional probes over FMI 3. |
| [`Fmi3SoilProbe`](Fmi3SoilProbe.md) | interface | Optional fixed surface measurement probe on an exported soil grid. |
| [`Fmi3Status`](Fmi3Status.md) | type | *Unverified: no doc comment* |
| [`Fmi3Step`](Fmi3Step.md) | interface | *Unverified: no doc comment* |
| [`Fmi3SubsystemPort`](Fmi3SubsystemPort.md) | type | *Unverified: no doc comment* |
| [`Fmi3Trigger`](Fmi3Trigger.md) | interface | *Unverified: no doc comment* |
| [`Fmi3Type`](Fmi3Type.md) | type | *Unverified: no doc comment* |
| [`Fmi3Value`](Fmi3Value.md) | type | *Unverified: no doc comment* |
| [`Fmi3Values`](Fmi3Values.md) | type | *Unverified: no doc comment* |
| [`Fmi3Variable`](Fmi3Variable.md) | interface | *Unverified: no doc comment* |
| [`fmiBodyFrame`](fmiBodyFrame.md) | function | `fmiBodyFrame(world, body, marker?)` samples the world-space moving frame (`position`, `rotation`, `linearVelocity`, `angularVelocity`) of a |
| [`FmiDerivative`](FmiDerivative.md) | type | The optional fourth argument counts scalar results for native FMI 3 arrays. |
| [`FmiEventUpdate`](FmiEventUpdate.md) | interface | *Unverified: no doc comment* |
| [`FmiExchangeSettings`](FmiExchangeSettings.md) | interface | *Unverified: no doc comment* |
| [`FmiMarker`](FmiMarker.md) | interface | A fixed marker on the authored body axes. Use the world's position and rotation dimensions. |
| [`FmiMovingFrame`](FmiMovingFrame.md) | interface | Parent-space position, unit quaternion and velocities, always in three dimensions. |
| [`FmiXmlNode`](FmiXmlNode.md) | interface | Read the element tree supplied by the application's XML parser. |
| [`parseFmi2Description`](parseFmi2Description.md) | function | `parseFmi2Description(root, mode?)` normalizes an FMI 2.0 `fmiModelDescription` XML element tree into a frozen `Fmi2Description` for `startF |
| [`parseFmi3Description`](parseFmi3Description.md) | function | `parseFmi3Description(root)` parses the FMI 3.0 `CoSimulation` declaration of an `fmiModelDescription` XML element tree into a frozen `Fmi3D |
| [`parseFmi3ModelExchangeDescription`](parseFmi3ModelExchangeDescription.md) | function | `parseFmi3ModelExchangeDescription(root)` parses the FMI 3.0 `ModelExchange` declaration and `<ModelStructure>` of an `fmiModelDescription`  |
| [`parseFmi3ScheduledExecutionDescription`](parseFmi3ScheduledExecutionDescription.md) | function | `parseFmi3ScheduledExecutionDescription(root)` parses the FMI 3.0 `ScheduledExecution` declaration of an `fmiModelDescription` XML tree, pro |
| [`readChronoFmiFrame`](readChronoFmiFrame.md) | function | `readChronoFmiFrame(session, name)` reads the 7 scalar pose variables of a Chrono `ChFrame` or `ChCoordsys` port from `session` and returns  |
| [`readChronoFmiMovingFrame`](readChronoFmiMovingFrame.md) | function | `readChronoFmiMovingFrame(session, name)` reads the 14 scalar pose and derivative variables of a Chrono `ChFrameMoving` port from `session`  |
| [`startFmi2`](startFmi2.md) | function | `startFmi2(description, unit, settings?)` wraps an already instantiated FMI 2.0 co-simulation unit in the shared FMI session API for steppin |
| [`startFmi2ModelExchange`](startFmi2ModelExchange.md) | function | `startFmi2ModelExchange(model, unit, settings)` drives an FMI 2.0 Model Exchange unit with an embedded classical 4th-order Runge-Kutta (RK4) |
| [`startFmi3`](startFmi3.md) | function | `startFmi3(description, instance, settings?)` runs an already instantiated FMI 3.0 co-simulation unit under the shared FMI session API, reso |
| [`startFmi3ModelExchange`](startFmi3ModelExchange.md) | function | `startFmi3ModelExchange(model, unit, settings)` drives an FMI 3.0 Model Exchange unit with an embedded 4th-order Runge-Kutta (RK4) integrato |
| [`startFmi3ScheduledExecution`](startFmi3ScheduledExecution.md) | function | `startFmi3ScheduledExecution(model, unit, settings?)` runs a synchronous FMI 3.0 Scheduled Execution unit over its parsed clock schedule, ac |
| [`stepFmi3World`](stepFmi3World.md) | function | `stepFmi3World(world, dt, links, advance?)` advances one or more coupled FMI sessions by `dt`, applies their reported forces and torques to  |
| [`stepFmiWorld`](stepFmiWorld.md) | function | `stepFmiWorld(world, dt, links, advance?)` is the FMI-version-neutral export alias of `stepFmi3World`, advancing coupled FMI 2.0 or FMI 3.0  |

<!-- END GENERATED -->
