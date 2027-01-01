[PhysJS Reference](../../index.md) / Vehicles

# Vehicles

<!-- BEGIN GENERATED (api-docs-gen) -->

119 public exports in category **Vehicles**.

| Export | Kind | Description |
| --- | --- | --- |
| [`advancePowertrain`](advancePowertrain.md) | function | Advance a standalone transmission, for example at a tracked vehicle's carrier. |
| [`applyVehicle`](applyVehicle.md) | function | Apply suspension, drive, steering and braking loads once before each fixed step. Supplying soil advances one four-wheel batch. Set mixedTerr |
| [`applyVehicleHandwheelLoad`](applyVehicleHandwheelLoad.md) | function | Load the handwheel relative to the seat for one step. Positive pull (N) acts towards the driver and positive torque (N m) steers right. |
| [`AutomaticTransmissionOptions`](AutomaticTransmissionOptions.md) | interface | *Unverified: no doc comment* |
| [`AxleHalfShafts`](AxleHalfShafts.md) | interface | *Unverified: no doc comment* |
| [`ConicalGearState`](ConicalGearState.md) | interface | End rates (rad/s) and mean reactions (N m) of a right-angle gear pair. |
| [`createMappedPowertrain`](createMappedPowertrain.md) | function | Validate and detach maps and ratios. Initial gear is first, with no previous exchange. |
| [`createVehicle`](createVehicle.md) | function | Validate and detach an authored driveline and suspension from its input data. |
| [`CVTPowertrainOptions`](CVTPowertrainOptions.md) | interface | Compact creation options which omit the empty CVT shift schedule. |
| [`CVTRange`](CVTRange.md) | interface | Vehicle-side speeds at the gearbox output before the final drive. The sole forward gear supplies the starting reduction. |
| [`CVTState`](CVTState.md) | interface | Current unsigned variable ratio and speed before the final drive. |
| [`CVTTransmissionOptions`](CVTTransmissionOptions.md) | interface | Compact CVT input. The created controller always exposes a shiftBands array. |
| [`CVTVehicleOptions`](CVTVehicleOptions.md) | interface | Compact CVT input. Vehicle.options retains the standard automatic settings shape. |
| [`detachVehicleSuspension`](detachVehicleSuspension.md) | function | Retire the controller's suspension bodies and their joints, keeping the chassis. |
| [`DifferentialLocks`](DifferentialLocks.md) | interface | Commanded clutch capacity fractions. Omitted commands release the lock for this step. |
| [`DrivenAxleOptions`](DrivenAxleOptions.md) | interface | One driven axle with an ideal final reduction and a symmetric differential. |
| [`getVehicleAntiRollState`](getVehicleAntiRollState.md) | function | Read the installed axle bars once each, with world reactions and energy. |
| [`getVehicleRockerBogieState`](getVehicleRockerBogieState.md) | function | Read live rocker/bogie pitch angles, wheel centers, bearing reactions and differential bar torque. |
| [`getVehicleState`](getVehicleState.md) | function | Read the initialized vehicle state. |
| [`getVehicleSteeringState`](getVehicleSteeringState.md) | function | Read physical wheel headings, tie-rod reactions and equivalent pinion torque. |
| [`getVehicleSuspensionState`](getVehicleSuspensionState.md) | function | Read four suspension states in the same order as applyVehicle(). |
| [`HalfShaftOptions`](HalfShaftOptions.md) | interface | Transverse half-shaft from a differential side gear to the existing wheel. |
| [`MappedPowertrain`](MappedPowertrain.md) | interface | Reusable controller. All evolving fields are contained in the serializable state. |
| [`MappedPowertrainOptions`](MappedPowertrainOptions.md) | interface | Reduction ratios are input speed divided by output speed. |
| [`MultiAxleVehicleOptions`](MultiAxleVehicleOptions.md) | interface | Multi-axle input where wheelbase, frontDrive and frontBrake derive automatically from axles. |
| [`PowertrainInput`](PowertrainInput.md) | interface | *Unverified: no doc comment* |
| [`PowertrainState`](PowertrainState.md) | interface | *Unverified: no doc comment* |
| [`PowertrainTelemetry`](PowertrainTelemetry.md) | interface | *Unverified: no doc comment* |
| [`previewPowertrain`](previewPowertrain.md) | function | Preview one synchronization with no mutation, including any clutch impulse. |
| [`setPowertrainState`](setPowertrainState.md) | function | Restore the entire controller without changing its configuration. |
| [`setVehicleEnabled`](setVehicleEnabled.md) | function | Pause or resume the chassis and all attached suspension carriers together. |
| [`setVehicleState`](setVehicleState.md) | function | Replace all four signed wheel speeds (rad/s) and accumulated angles (rad) atomically. |
| [`setVehicleSteering`](setVehicleSteering.md) | function | Set the physical rack target without evaluating tyres. Positive steers towards +X. |
| [`setVehicleTelescopeLength`](setVehicleTelescopeLength.md) | function | Set the rest length of the telescoping section (m). Held until changed. |
| [`ShaftDrivelineInput`](ShaftDrivelineInput.md) | interface | *Unverified: no doc comment* |
| [`ShaftDrivelineOptions`](ShaftDrivelineOptions.md) | interface | *Unverified: no doc comment* |
| [`ShaftDrivelineResult`](ShaftDrivelineResult.md) | interface | *Unverified: no doc comment* |
| [`ShaftDrivelineStand`](ShaftDrivelineStand.md) | interface | Driveline on a fixed or recoiling dynamometer. Positive shaft torque drives the vehicle forward. |
| [`ShaftDrivelineTelemetry`](ShaftDrivelineTelemetry.md) | interface | *Unverified: no doc comment* |
| [`ShaftFlexOptions`](ShaftFlexOptions.md) | interface | *Unverified: no doc comment* |
| [`ShaftFlexReaction`](ShaftFlexReaction.md) | interface | *Unverified: no doc comment* |
| [`ShaftFlexState`](ShaftFlexState.md) | interface | *Unverified: no doc comment* |
| [`ShaftFlexTelemetry`](ShaftFlexTelemetry.md) | interface | *Unverified: no doc comment* |
| [`ShaftHousingReaction`](ShaftHousingReaction.md) | interface | *Unverified: no doc comment* |
| [`ShaftTwist`](ShaftTwist.md) | interface | Relative coordinates measured from the driven end toward the driving end. |
| [`stepShaftDriveline`](stepShaftDriveline.md) | function | Advance the shaft stand without hidden history. Feed back wheelSpeeds and, for flexible sections, flexState. Clutches are phase independent. |
| [`Vehicle`](Vehicle.md) | interface | Vehicle model and its current state. |
| [`VehicleAntiRollArm`](VehicleAntiRollArm.md) | interface | *Unverified: no doc comment* |
| [`VehicleAntiRollArmState`](VehicleAntiRollArmState.md) | interface | *Unverified: no doc comment* |
| [`VehicleAntiRollOptions`](VehicleAntiRollOptions.md) | interface | Two coaxial cranks on chassis +X bearings, linked by a torsion spring. |
| [`VehicleAntiRollState`](VehicleAntiRollState.md) | interface | *Unverified: no doc comment* |
| [`VehicleArm`](VehicleArm.md) | interface | *Unverified: no doc comment* |
| [`VehicleArmOptions`](VehicleArmOptions.md) | interface | Geometry in the chassis frame at the configured initial hub height. |
| [`VehicleArmState`](VehicleArmState.md) | interface | *Unverified: no doc comment* |
| [`VehicleAxleLink`](VehicleAxleLink.md) | interface | *Unverified: no doc comment* |
| [`VehicleAxleLinkOptions`](VehicleAxleLinkOptions.md) | interface | *Unverified: no doc comment* |
| [`VehicleAxleLinkState`](VehicleAxleLinkState.md) | interface | *Unverified: no doc comment* |
| [`VehicleAxleOptions`](VehicleAxleOptions.md) | interface | Configuration of one left/right wheel axle in chassis coordinates (+Z forward, +Y up). |
| [`VehicleAxles`](VehicleAxles.md) | interface | *Unverified: no doc comment* |
| [`VehicleCardan`](VehicleCardan.md) | interface | *Unverified: no doc comment* |
| [`VehicleCardanOptions`](VehicleCardanOptions.md) | interface | *Unverified: no doc comment* |
| [`VehicleCardanState`](VehicleCardanState.md) | interface | *Unverified: no doc comment* |
| [`VehicleColumnOptions`](VehicleColumnOptions.md) | interface | *Unverified: no doc comment* |
| [`VehicleColumnState`](VehicleColumnState.md) | interface | *Unverified: no doc comment* |
| [`VehicleInput`](VehicleInput.md) | interface | Control inputs for the vehicle. |
| [`VehicleLeafAxle`](VehicleLeafAxle.md) | interface | *Unverified: no doc comment* |
| [`VehicleLeafAxleOptions`](VehicleLeafAxleOptions.md) | interface | Ideal leaf guidance with two axial spring-dampers. |
| [`VehicleLeafAxleState`](VehicleLeafAxleState.md) | interface | *Unverified: no doc comment* |
| [`VehicleMacPherson`](VehicleMacPherson.md) | interface | *Unverified: no doc comment* |
| [`VehicleMacPhersonOptions`](VehicleMacPhersonOptions.md) | interface | All points are [outboard, up, forward] in metres from the assembled hub. Inertias are principal moments in initial chassis axes at the speci |
| [`VehicleMacPhersonState`](VehicleMacPhersonState.md) | interface | *Unverified: no doc comment* |
| [`VehicleOptions`](VehicleOptions.md) | interface | Multi-axle wheeled vehicle configuration (2 or more axles), local forward +Z and up +Y. |
| [`VehiclePitman`](VehiclePitman.md) | interface | *Unverified: no doc comment* |
| [`VehiclePitmanOptions`](VehiclePitmanOptions.md) | interface | *Unverified: no doc comment* |
| [`VehiclePitmanState`](VehiclePitmanState.md) | interface | *Unverified: no doc comment* |
| [`VehicleRockerBogie`](VehicleRockerBogie.md) | interface | Installed physical rocker-bogie suspension handles and wheel-to-arm hub bindings. |
| [`VehicleRockerBogieLinkOptions`](VehicleRockerBogieLinkOptions.md) | interface | Configuration of one rocker or bogie link arm (mirrored symmetrically across ±X). |
| [`VehicleRockerBogieOptions`](VehicleRockerBogieOptions.md) | interface | Physical 6-wheel rocker-bogie linkage with a bilateral differential bar between left and right rockers. |
| [`VehicleRockerBogieSideHandles`](VehicleRockerBogieSideHandles.md) | interface | Handles for one side (left or right) of the rocker-bogie linkage. |
| [`VehicleRockerBogieSideState`](VehicleRockerBogieSideState.md) | interface | Live kinematic and bearing-reaction telemetry for one side of the rocker-bogie linkage. |
| [`VehicleRockerBogieState`](VehicleRockerBogieState.md) | interface | Live state of the physical rocker-bogie linkage and differential bar. |
| [`VehicleShaftDrive`](VehicleShaftDrive.md) | interface | Internal mechanism owned by a vehicle. Read and replace state via getVehicleState and setVehicleState. |
| [`VehicleShaftDriveOptions`](VehicleShaftDriveOptions.md) | interface | Optional crank, turbine, stepped transmission and open differentials. All engine and transmission speeds below use rad/s. Vehicle torqueCurv |
| [`VehicleShaftDriveState`](VehicleShaftDriveState.md) | interface | Complete integration memory except the four wheel states, held by VehicleState. |
| [`VehicleShaftTelemetry`](VehicleShaftTelemetry.md) | interface | End rates and mean torques during one accepted vehicle step. |
| [`VehicleShockOptions`](VehicleShockOptions.md) | interface | Symmetric shock mounting at the initial suspension pose. |
| [`VehicleShockState`](VehicleShockState.md) | interface | *Unverified: no doc comment* |
| [`VehicleSpinReaction`](VehicleSpinReaction.md) | interface | One bearing's change of direction. Vectors are expressed in the world frame. |
| [`VehicleSpinTransport`](VehicleSpinTransport.md) | interface | *Unverified: no doc comment* |
| [`VehicleState`](VehicleState.md) | interface | A detached, JSON-serializable controller checkpoint. Save alongside the world snapshot. |
| [`VehicleSteeringColumn`](VehicleSteeringColumn.md) | interface | *Unverified: no doc comment* |
| [`VehicleSteeringMode`](VehicleSteeringMode.md) | type | Multi-axle steering kinematics mode. |
| [`VehicleSteeringOptions`](VehicleSteeringOptions.md) | interface | Front geometry measured in chassis axes at the initial suspension pose. |
| [`VehicleSteeringRack`](VehicleSteeringRack.md) | interface | *Unverified: no doc comment* |
| [`VehicleSteeringRotor`](VehicleSteeringRotor.md) | interface | *Unverified: no doc comment* |
| [`VehicleSteeringState`](VehicleSteeringState.md) | interface | *Unverified: no doc comment* |
| [`VehicleStopState`](VehicleStopState.md) | interface | *Unverified: no doc comment* |
| [`VehicleStrut`](VehicleStrut.md) | interface | Live rigid-body and joint handles, owned by the world. |
| [`VehicleSuspensionOptions`](VehicleSuspensionOptions.md) | interface | One sprung carrier per wheel. The chassis mass excludes carriers and any arms. |
| [`VehicleSuspensionState`](VehicleSuspensionState.md) | interface | Geometry now and reaction on the carrier from the last rigid solve. |
| [`VehicleSuspensionStops`](VehicleSuspensionStops.md) | type | Positive engagement lengths and [penetration, force] tables in metres and N. |
| [`VehicleTelemetry`](VehicleTelemetry.md) | interface | Measurements from the vehicle simulation. |
| [`VehicleTelescope`](VehicleTelescope.md) | interface | *Unverified: no doc comment* |
| [`VehicleTelescopeOptions`](VehicleTelescopeOptions.md) | interface | *Unverified: no doc comment* |
| [`VehicleTelescopeState`](VehicleTelescopeState.md) | interface | *Unverified: no doc comment* |
| [`VehicleThreeLinkAxle`](VehicleThreeLinkAxle.md) | interface | *Unverified: no doc comment* |
| [`VehicleThreeLinkAxleOptions`](VehicleThreeLinkAxleOptions.md) | interface | Rear solid axle located by three inertial links, with two sprung seats. |
| [`VehicleThreeLinkAxleState`](VehicleThreeLinkAxleState.md) | interface | *Unverified: no doc comment* |
| [`VehicleTieRod`](VehicleTieRod.md) | interface | *Unverified: no doc comment* |
| [`VehicleTieRodState`](VehicleTieRodState.md) | interface | *Unverified: no doc comment* |
| [`VehicleTrailingArm`](VehicleTrailingArm.md) | interface | *Unverified: no doc comment* |
| [`VehicleTrailingArmOptions`](VehicleTrailingArmOptions.md) | interface | All points are offsets from the initial rear hub in metres, in [outboard, up, forward] order. Geometry is mirrored across the vehicle. |
| [`VehicleTrailingArmState`](VehicleTrailingArmState.md) | interface | *Unverified: no doc comment* |
| [`VehicleTreadState`](VehicleTreadState.md) | interface | Width-resolved wheel load. Strips absent from the array carry no load. |
| [`VehicleTreadStrip`](VehicleTreadStrip.md) | interface | Wrench from one loaded strip. All forces and moments include its width fraction. |
| [`VehicleWheel`](VehicleWheel.md) | interface | Wheel attached to a vehicle. |
| [`VehicleWishbone`](VehicleWishbone.md) | interface | *Unverified: no doc comment* |
| [`VehicleWishboneOptions`](VehicleWishboneOptions.md) | interface | *Unverified: no doc comment* |
| [`VehicleWishboneState`](VehicleWishboneState.md) | interface | *Unverified: no doc comment* |

<!-- END GENERATED -->
