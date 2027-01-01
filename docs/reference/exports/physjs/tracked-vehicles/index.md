[PhysJS Reference](../../index.md) / Tracked Vehicles

# Tracked Vehicles

<!-- BEGIN GENERATED (api-docs-gen) -->

71 public exports in category **Tracked Vehicles**.

| Export | Kind | Description |
| --- | --- | --- |
| [`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) | function | `applyArticulatedTrackSoil(world, soil, tracks, dt)` submits every shoe (and any band web segment) of one or more `ArticulatedTrack` instanc |
| [`applyTrackDrive`](applyTrackDrive.md) | function | `applyTrackDrive(world, drive, input)` validates and queues one-step input drive `torque` (N m) on the carrier (or conical pinion) with equa |
| [`applyTrackedVehicle`](applyTrackedVehicle.md) | function | `applyTrackedVehicle(world, vehicle, input, dt, soil?)` evaluates lower-run track contacts against rigid road colliders (and optional deform |
| [`ArticulatedTrack`](ArticulatedTrack.md) | interface | Bodies and connections of an articulated track. |
| [`ArticulatedTrackOptions`](ArticulatedTrackOptions.md) | interface | One track, mounted in the chassis frame with +Y up and +Z forward. |
| [`ArticulatedTrackSoilReaction`](ArticulatedTrackSoilReaction.md) | interface | Soil reaction on an articulated track. |
| [`ArticulatedTrackState`](ArticulatedTrackState.md) | interface | Measured state of an articulated track. |
| [`createArticulatedTrack`](createArticulatedTrack.md) | function | `createArticulatedTrack(world, chassis, options)` constructs a physical articulated chain of rigid shoe bodies, pin hinges (single-pin, doub |
| [`createTrackDrive`](createTrackDrive.md) | function | `createTrackDrive(world, chassis, options)` atomically builds a pair of left and right `ArticulatedTrack` belts separated by `gauge` togethe |
| [`createTrackedVehicle`](createTrackedVehicle.md) | function | `createTrackedVehicle(world, chassis, options)` constructs a detached continuous-belt tracked vehicle controller (`TrackedVehicle`) bound to |
| [`DoublePinTrackOptions`](DoublePinTrackOptions.md) | interface | Double-pin track with a spanning connector or two independent outboard links. |
| [`getArticulatedTrackState`](getArticulatedTrackState.md) | function | `getArticulatedTrackState(world, track)` reads live sprocket `angularVelocity` (rad/s), `driveTorque` (N m), mean belt `speed` (m/s), per-pi |
| [`getTrackArmState`](getTrackArmState.md) | function | `getTrackArmState(world, arm)` reads the relative rotation `angle` (rad), angular `speed` (rad/s), world pivot `force`/`torque`, torsion-bar |
| [`getTrackBogieState`](getTrackBogieState.md) | function | `getTrackBogieState(world, bogie)` reads the relative pitch `angle` (rad), pitch `speed` (rad/s), world pivot `force`/`torque`, and optional |
| [`getTrackDistanceIdlerState`](getTrackDistanceIdlerState.md) | function | `getTrackDistanceIdlerState(world, idler)` reads the live carrier pitch `angle` (rad), pitch `speed` (rad/s), idler `spinSpeed` (rad/s), wor |
| [`getTrackDriveState`](getTrackDriveState.md) | function | `getTrackDriveState(world, drive)` reads live planetary `differential` state, optional `conical` gearset speeds/torques/housing reaction, `l |
| [`getTrackIdlerState`](getTrackIdlerState.md) | function | `getTrackIdlerState(world, idler)` reads the live guide `travel` (m), `speed` (m/s), idler `spinSpeed` (rad/s), guide reactions (`force`, `t |
| [`getTrackSuspensionState`](getTrackSuspensionState.md) | function | `getTrackSuspensionState(world, wheel)` reads the live suspension travel (m), travel speed (m/s), wheel `spinSpeed` (rad/s), `preload` (N),  |
| [`measureTrackDrive`](measureTrackDrive.md) | function | `measureTrackDrive(world, drive, terrain, contacts, dt)` aggregates post-solve shoe-to-terrain contact impulses (`SolvedContact[]`) from an  |
| [`RoutedTrackDriveOptions`](RoutedTrackDriveOptions.md) | interface | Separate measured pin routes, roller stations and wheel mass properties for each belt. Track centre now locates the midpoint of the two spro |
| [`RoutedTrackOptions`](RoutedTrackOptions.md) | type | *Unverified: no doc comment* |
| [`setTrackArmPreload`](setTrackArmPreload.md) | function | `setTrackArmPreload(world, arm, torque)` updates the torsion-bar preload torque (N m) at the assembled angle on an independent road-wheel `T |
| [`setTrackBogiePreload`](setTrackBogiePreload.md) | function | `setTrackBogiePreload(world, bogie, input)` adjusts the vertical heave preload `force` (N, downward) and/or pitch torsion preload `torque` ( |
| [`setTrackIdlerDistance`](setTrackIdlerDistance.md) | function | `setTrackIdlerDistance(world, idler, distance, duration)` commands a constant-rate ramp on a `TrackDistanceIdler` actuator from its current  |
| [`setTrackIdlerPreload`](setTrackIdlerPreload.md) | function | `setTrackIdlerPreload(world, idler, preload)` updates the signed axial spring preload force (N) at the assembled tensioner length on a guide |
| [`setTrackPreload`](setTrackPreload.md) | function | `setTrackPreload(world, wheel, preload)` updates the outward spring preload force (N) at zero travel for a spring-mounted `TrackWheel` (road |
| [`stepTrackDrive`](stepTrackDrive.md) | function | `stepTrackDrive(world, drive, input, dt, options)` atomically applies `input` (and an optional chassis `drawbar` load), advances `world` by  |
| [`TrackArm`](TrackArm.md) | interface | *Unverified: no doc comment* |
| [`TrackArmOptions`](TrackArmOptions.md) | interface | All offsets are from the assembled road wheel centre, in chassis axes. |
| [`TrackArmState`](TrackArmState.md) | interface | *Unverified: no doc comment* |
| [`TrackBand`](TrackBand.md) | interface | Web bodies follow each shoe in belt order, including the closing web. |
| [`TrackBandOptions`](TrackBandOptions.md) | interface | Compliant belt between neighboring tread bodies, sharing their backing thickness. |
| [`TrackBogie`](TrackBogie.md) | interface | Pivoting support for a pair of track wheels. |
| [`trackBogieHydraulicAttachment`](trackBogieHydraulicAttachment.md) | function | `trackBogieHydraulicAttachment(world, bogie, referenceLength)` builds a `HydraulicAttachment` connecting a sprung walking-beam `TrackBogie`  |
| [`TrackBogieOptions`](TrackBogieOptions.md) | interface | A walking beam connects two consecutive road wheels to a shared chassis pivot. |
| [`TrackBogieState`](TrackBogieState.md) | interface | Measured pivot motion and the last reaction on the beam. |
| [`TrackContact`](TrackContact.md) | interface | Contact of a track with the terrain. |
| [`trackDifferential`](trackDifferential.md) | function | `trackDifferential(input)` evaluates one analytical speed-sensitive limited-slip torque split and skid-steering modulation across left and r |
| [`TrackDifferentialInput`](TrackDifferentialInput.md) | interface | *Unverified: no doc comment* |
| [`TrackDifferentialTelemetry`](TrackDifferentialTelemetry.md) | interface | *Unverified: no doc comment* |
| [`TrackDistanceIdler`](TrackDistanceIdler.md) | interface | *Unverified: no doc comment* |
| [`TrackDistanceIdlerOptions`](TrackDistanceIdlerOptions.md) | interface | All assembly offsets including the road arm eye refer to the original idler hub in chassis XYZ (m). |
| [`TrackDistanceIdlerState`](TrackDistanceIdlerState.md) | interface | *Unverified: no doc comment* |
| [`TrackDrive`](TrackDrive.md) | interface | Stable handles and IDs. The world owns all of the evolving state. |
| [`TrackDriveInput`](TrackDriveInput.md) | interface | *Unverified: no doc comment* |
| [`TrackDrivelineOptions`](TrackDrivelineOptions.md) | interface | *Unverified: no doc comment* |
| [`TrackDriveMotion`](TrackDriveMotion.md) | interface | *Unverified: no doc comment* |
| [`TrackDriveOptions`](TrackDriveOptions.md) | interface | *Unverified: no doc comment* |
| [`TrackDriveState`](TrackDriveState.md) | interface | *Unverified: no doc comment* |
| [`TrackDriveStep`](TrackDriveStep.md) | interface | *Unverified: no doc comment* |
| [`TrackedVehicle`](TrackedVehicle.md) | interface | Vehicle with a track on each side. |
| [`TrackedVehicleInput`](TrackedVehicleInput.md) | interface | Inputs for driving a tracked vehicle. |
| [`TrackedVehicleOptions`](TrackedVehicleOptions.md) | interface | Two parallel tracks in chassis coordinates, +Y up and +Z forward. |
| [`TrackedVehicleTelemetry`](TrackedVehicleTelemetry.md) | interface | Combined measurements for a tracked vehicle. |
| [`TrackGroundState`](TrackGroundState.md) | interface | *Unverified: no doc comment* |
| [`TrackIdler`](TrackIdler.md) | interface | *Unverified: no doc comment* |
| [`TrackIdlerOptions`](TrackIdlerOptions.md) | interface | All offsets are from the idler wheel centre at assembly, in chassis axes (m). |
| [`TrackIdlerState`](TrackIdlerState.md) | interface | *Unverified: no doc comment* |
| [`TrackPinBushingOptions`](TrackPinBushingOptions.md) | interface | Spring and damper coefficients of each track hinge, excluding free pitch. |
| [`TrackPinPairState`](TrackPinPairState.md) | interface | Resultant on the following link(s) at a pair of outboard pins. |
| [`TrackPinState`](TrackPinState.md) | interface | State of a joint between track links. |
| [`TrackRoute`](TrackRoute.md) | interface | Coordinates are [Y,Z] in metres from the sprocket centre in chassis axes. |
| [`TrackShoePose`](TrackShoePose.md) | interface | Pose of an individual track shoe. |
| [`trackShoePoses`](trackShoePoses.md) | function | `trackShoePoses(vehicle, side)` computes the chassis-local unloaded `{ index, position, tangent, normal }` of every shoe (`0 .. shoeCount -  |
| [`TrackSide`](TrackSide.md) | type | Side of a tracked vehicle. |
| [`TrackSprocketState`](TrackSprocketState.md) | interface | *Unverified: no doc comment* |
| [`TrackState`](TrackState.md) | interface | State of one track. |
| [`TrackSuspension`](TrackSuspension.md) | interface | A guided axle with a linear spring, viscous damper and two travel stops. |
| [`TrackSuspensionState`](TrackSuspensionState.md) | interface | Current suspension measurements for one track wheel. |
| [`TrackTelemetry`](TrackTelemetry.md) | interface | Measurements from one track. |
| [`TrackWheel`](TrackWheel.md) | interface | Wheel that guides the articulated track. |

<!-- END GENERATED -->
