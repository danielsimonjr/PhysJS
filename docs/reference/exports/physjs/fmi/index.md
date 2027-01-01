[PhysJS Reference](../../index.md) / FMI

# FMI

<!-- BEGIN GENERATED (api-docs-gen) -->

75 public exports in category **FMI**.

| Export | Kind | Description |
| --- | --- | --- |
| [`chronoFmiFrameValues`](chronoFmiFrameValues.md) | function | Pack a ChFrame or ChFrameMoving into scalar inputs for either FMI version. |
| [`chronoFmiQuaternion`](chronoFmiQuaternion.md) | function | Scalar names for a ChQuaternion port in scalar-first order. |
| [`chronoFmiVector`](chronoFmiVector.md) | function | Scalar names for a ChVector3d port. |
| [`exportFmi3ModelExchange`](exportFmi3ModelExchange.md) | function | Export smooth, rigid bodies and reduced mechanisms for a host-owned FMI 3 integrator. The continuous states use principal-frame poses and wo |
| [`exportFmi3Scenario`](exportFmi3Scenario.md) | function | Compile a rigid, reduced or subsystem (vehicle, hydraulic, soil, fluid, soft-body) scenario to a reusable FMI 3 co-simulation model. Each in |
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
| [`fmi3IntermediateReferences`](fmi3IntermediateReferences.md) | function | Select the required intermediate variables before instantiating a co-simulation unit. |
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
| [`fmiBodyFrame`](fmiBodyFrame.md) | function | Sample a moving marker, accounting for mass offsets and prescribed platform velocities. |
| [`FmiDerivative`](FmiDerivative.md) | type | The optional fourth argument counts scalar results for native FMI 3 arrays. |
| [`FmiEventUpdate`](FmiEventUpdate.md) | interface | *Unverified: no doc comment* |
| [`FmiExchangeSettings`](FmiExchangeSettings.md) | interface | *Unverified: no doc comment* |
| [`FmiMarker`](FmiMarker.md) | interface | A fixed marker on the authored body axes. Use the world's position and rotation dimensions. |
| [`FmiMovingFrame`](FmiMovingFrame.md) | interface | Parent-space position, unit quaternion and velocities, always in three dimensions. |
| [`FmiXmlNode`](FmiXmlNode.md) | interface | Read the element tree supplied by the application's XML parser. |
| [`parseFmi2Description`](parseFmi2Description.md) | function | Normalize FMI 2 scalar declarations for the shared session and port API. |
| [`parseFmi3Description`](parseFmi3Description.md) | function | Extract the FMI 3 co-simulation declaration, without loading code or reading files. |
| [`parseFmi3ModelExchangeDescription`](parseFmi3ModelExchangeDescription.md) | function | Resolve states by value reference in the order of ModelStructure. |
| [`parseFmi3ScheduledExecutionDescription`](parseFmi3ScheduledExecutionDescription.md) | function | *Unverified: no doc comment* |
| [`readChronoFmiFrame`](readChronoFmiFrame.md) | function | Read a ChFrame or ChCoordsys. The sign of the reported quaternion is preserved. |
| [`readChronoFmiMovingFrame`](readChronoFmiMovingFrame.md) | function | Convert the parent-space quaternion derivative to a world angular velocity. |
| [`startFmi2`](startFmi2.md) | function | *Unverified: no doc comment* |
| [`startFmi2ModelExchange`](startFmi2ModelExchange.md) | function | Integrate a model exchange component with held scalar inputs and localized events. |
| [`startFmi3`](startFmi3.md) | function | Run an already instantiated co-simulation unit. The application retains ownership of the instance. |
| [`startFmi3ModelExchange`](startFmi3ModelExchange.md) | function | *Unverified: no doc comment* |
| [`startFmi3ScheduledExecution`](startFmi3ScheduledExecution.md) | function | Run one synchronous scheduled-execution FMU, ordering equal-time tasks by ascending priority and XML position. Communication times are absol |
| [`stepFmi3World`](stepFmi3World.md) | function | Advance FMUs from the initial pose, then integrate their loads over one rigid step. |
| [`stepFmiWorld`](stepFmiWorld.md) | function | Advance FMUs from the initial pose, then integrate their loads over one rigid step. |

<!-- END GENERATED -->
