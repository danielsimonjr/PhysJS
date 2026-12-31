[PhysJS Reference](../../index.md) / Tracked Vehicles

# Tracked Vehicles

<!-- BEGIN GENERATED (api-docs-gen) -->

71 public exports in category **Tracked Vehicles**.

| Export | Kind | Description |
| --- | --- | --- |
| [`applyArticulatedTrackSoil`](applyArticulatedTrackSoil.md) | function | Queue the soil wrench on each actual shoe before step(). Submit all tracks on the same grid together, including any shoes detached by a brok |
| [`applyTrackDrive`](applyTrackDrive.md) | function | Queue torque for one world step and set held pack commands. Validate the whole command first. |
| [`applyTrackedVehicle`](applyTrackedVehicle.md) | function | Advance the belts and add loads to the rigid world once before each matching step. |
| [`ArticulatedTrack`](ArticulatedTrack.md) | interface | Bodies and connections of an articulated track. |
| [`ArticulatedTrackOptions`](ArticulatedTrackOptions.md) | interface | One track, mounted in the chassis frame with +Y up and +Z forward. |
| [`ArticulatedTrackSoilReaction`](ArticulatedTrackSoilReaction.md) | interface | Soil reaction on an articulated track. |
| [`ArticulatedTrackState`](ArticulatedTrackState.md) | interface | Measured state of an articulated track. |
| [`createArticulatedTrack`](createArticulatedTrack.md) | function | Construct a closed chain around the driven rear sprocket and free idler. Use setJointMotor(world, track.sprocket.axle, speed, torque) to dri |
| [`createTrackDrive`](createTrackDrive.md) | function | Build two belts, a freely rotating input and three friction packs atomically. The differential constrains twice the carrier speed to the sum |
| [`createTrackedVehicle`](createTrackedVehicle.md) | function | Create two independent sprocket states and a detached suspension configuration. |
| [`DoublePinTrackOptions`](DoublePinTrackOptions.md) | interface | Double-pin track with a spanning connector or two independent outboard links. |
| [`getArticulatedTrackState`](getArticulatedTrackState.md) | function | Read the actual motion and pin reactions. No separate track stepping is needed. |
| [`getTrackArmState`](getTrackArmState.md) | function | Inspect the suspended wheel carrier and its optional off-axis shock. |
| [`getTrackBogieState`](getTrackBogieState.md) | function | Motion relative to the chassis and the previous pivot reaction on the beam in world axes. |
| [`getTrackDistanceIdlerState`](getTrackDistanceIdlerState.md) | function | Read the geometry and world reactions of the prescribed idler linkage. |
| [`getTrackDriveState`](getTrackDriveState.md) | function | Sample live shaft speeds and signed reactions from the last completed solve. |
| [`getTrackIdlerState`](getTrackIdlerState.md) | function | Read the independent guide, wheel bearing and spring-damper loads. |
| [`getTrackSuspensionState`](getTrackSuspensionState.md) | function | Read the suspension joint for a wheel in the world. |
| [`measureTrackDrive`](measureTrackDrive.md) | function | Measure one drive from the postSolve records of an ordinary world step. Call once per drive after advancing a world which contains multiple  |
| [`RoutedTrackDriveOptions`](RoutedTrackDriveOptions.md) | interface | Separate measured pin routes, roller stations and wheel mass properties for each belt. Track centre now locates the midpoint of the two spro |
| [`RoutedTrackOptions`](RoutedTrackOptions.md) | type | *Unverified: no doc comment* |
| [`setTrackArmPreload`](setTrackArmPreload.md) | function | Change the torsion-bar preload without moving the carrier or changing its speed. |
| [`setTrackBogiePreload`](setTrackBogiePreload.md) | function | Adjust the spring loads at the assembled pose without moving the pivot. Force acts downward (N), signed torque about chassis +X (N m). |
| [`setTrackIdlerDistance`](setTrackIdlerDistance.md) | function | Begin a constant-rate motion from the actual separation, then hold the final length. |
| [`setTrackIdlerPreload`](setTrackIdlerPreload.md) | function | Set the signed axial spring force at the assembled length, preserving the current motion. |
| [`setTrackPreload`](setTrackPreload.md) | function | Set the outward spring force at zero travel (N), preserving the current pose and velocity. |
| [`stepTrackDrive`](stepTrackDrive.md) | function | Queue torque, modulate brakes, load the drawbar and advance the whole world once. Commit the trial only after all contact telemetry has been |
| [`TrackArm`](TrackArm.md) | interface | *Unverified: no doc comment* |
| [`TrackArmOptions`](TrackArmOptions.md) | interface | All offsets are from the assembled road wheel centre, in chassis axes. |
| [`TrackArmState`](TrackArmState.md) | interface | *Unverified: no doc comment* |
| [`TrackBand`](TrackBand.md) | interface | Web bodies follow each shoe in belt order, including the closing web. |
| [`TrackBandOptions`](TrackBandOptions.md) | interface | Compliant belt between neighboring tread bodies, sharing their backing thickness. |
| [`TrackBogie`](TrackBogie.md) | interface | Pivoting support for a pair of track wheels. |
| [`trackBogieHydraulicAttachment`](trackBogieHydraulicAttachment.md) | function | Fit a vertical hydraulic strut to a sprung walking beam. The fixed pin is referenceLength metres above the unloaded pivot. The moving pin is |
| [`TrackBogieOptions`](TrackBogieOptions.md) | interface | A walking beam connects two consecutive road wheels to a shared chassis pivot. |
| [`TrackBogieState`](TrackBogieState.md) | interface | Measured pivot motion and the last reaction on the beam. |
| [`TrackContact`](TrackContact.md) | interface | Contact of a track with the terrain. |
| [`trackDifferential`](trackDifferential.md) | function | Compute one analytical limited-slip split with no history or implied brake. |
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
| [`trackShoePoses`](trackShoePoses.md) | function | Labelled shoe centres along two straight runs and two semicircular wraps. |
| [`TrackSide`](TrackSide.md) | type | Side of a tracked vehicle. |
| [`TrackSprocketState`](TrackSprocketState.md) | interface | *Unverified: no doc comment* |
| [`TrackState`](TrackState.md) | interface | State of one track. |
| [`TrackSuspension`](TrackSuspension.md) | interface | A guided axle with a linear spring, viscous damper and two travel stops. |
| [`TrackSuspensionState`](TrackSuspensionState.md) | interface | Current suspension measurements for one track wheel. |
| [`TrackTelemetry`](TrackTelemetry.md) | interface | Measurements from one track. |
| [`TrackWheel`](TrackWheel.md) | interface | Wheel that guides the articulated track. |

<!-- END GENERATED -->
