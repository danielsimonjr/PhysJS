[PhysJS Reference](../../index.md) / Soil & Terramechanics

# Soil & Terramechanics

<!-- BEGIN GENERATED (api-docs-gen) -->

28 public exports in category **Soil & Terramechanics**.

| Export | Kind | Description |
| --- | --- | --- |
| [`applySoil`](applySoil.md) | function | `applySoil(world, soil, footprints, dt)` advances the deformable `soil` grid by `dt` seconds under a batch of 3-D body-local `SoilLoad`s, co |
| [`BulldozingOptions`](BulldozingOptions.md) | interface | Settings for the flow of displaced soil. |
| [`createSoil`](createSoil.md) | function | `createSoil(input)` validates soil grid geometry, Bekker/Mohr-Coulomb/Janosi-Hanamoto material properties, and optional multi-material palet |
| [`PrescribedFootprint`](PrescribedFootprint.md) | interface | Horizontal bottom surface with prescribed world center, velocity and angular velocity. |
| [`previewSoil`](previewSoil.md) | function | `previewSoil(world, soil, footprints, dt)` evaluates the soil contact forces, torques, areas, and sinkages for a batch of 3-D body-local `So |
| [`previewSoilWheels`](previewSoilWheels.md) | function | `previewSoilWheels(soil, wheels, dt)` evaluates the soil contact forces, torques, areas, and sinkages for a batch of rigid cylindrical `Soil |
| [`Soil`](Soil.md) | interface | Current state of the deformable terrain. |
| [`SoilColliderFootprint`](SoilColliderFootprint.md) | interface | Use the exposed underside of a union of physical colliders for soil contact. |
| [`soilComposition`](soilComposition.md) | function | Material volume fractions at `(x, z)` in palette order, or `undefined` outside the grid. |
| [`SoilContact`](SoilContact.md) | interface | Interaction between a collider and the soil. |
| [`SoilContactShear`](SoilContactShear.md) | interface | Alternate shear law over the specified fraction of the contact area. |
| [`SoilFootprint`](SoilFootprint.md) | interface | Bottom surface in body coordinates. Velocity adds local tread motion to rigid motion. |
| [`soilHeight`](soilHeight.md) | function | `soilHeight(soil, x, z)` returns the current deformed surface elevation `rest[k] - sinkage[k]` (m) of the soil cell containing `(x, z)`, or  |
| [`SoilLayer`](SoilLayer.md) | type | A boundary in metres below the local reference elevation. The deeper material applies at the boundary and down to the next boundary. |
| [`SoilLoad`](SoilLoad.md) | type | Load applied to the soil. |
| [`SoilMaterial`](SoilMaterial.md) | interface | Properties of a vertical soil column. |
| [`soilMaterialIndex`](soilMaterialIndex.md) | function | `soilMaterialIndex(soil, x, z, depth?)` returns the `soil.materials` palette index at cell `(x, z)` at non-negative `depth` (m) below the re |
| [`SoilMixingOptions`](SoilMixingOptions.md) | interface | Controls for vertical inter-layer mixing and horizontal spoil composition transport. |
| [`SoilOptions`](SoilOptions.md) | interface | Soil grid and material settings. |
| [`soilPressure`](soilPressure.md) | function | `soilPressure(soil, depth, width, rut?, verticalVelocity?, materialIndex?)` evaluates the homogeneous Bekker loading/unloading contact press |
| [`soilPressureAt`](soilPressureAt.md) | function | `soilPressureAt(soil, x, z, depth, width, verticalVelocity?)` evaluates the vertical contact pressure (Pa) under a trial tool of width `widt |
| [`soilSample`](soilSample.md) | function | `soilSample(soil, x, z)` reads the complete local state of the soil cell containing `(x, z)` — material index, deformed height, finite-diffe |
| [`SoilSample`](SoilSample-interface-2.md) | interface | Local measurement of the soil state. |
| [`soilUnloadedHeight`](soilUnloadedHeight.md) | function | `soilUnloadedHeight(soil, x, z)` returns the rebounded surface elevation `rest[k] - rut[k]` (m) that cell `(x, z)` attains after elastic unl |
| [`SoilWheel`](SoilWheel.md) | interface | World-space cylinder with prescribed velocity and rotation. |
| [`stepSoil`](stepSoil.md) | function | `stepSoil(soil, footprints, dt)` advances the deformable `soil` grid by `dt` seconds under a batch of prescribed world-space rectangular `Pr |
| [`stepSoilWheels`](stepSoilWheels.md) | function | `stepSoilWheels(soil, wheels, dt, validate?)` advances the deformable `soil` grid by `dt` seconds under a batch of rigid cylindrical `SoilWh |
| [`validateSoilLoads`](validateSoilLoads.md) | function | `validateSoilLoads(world, loads)` validates every `SoilLoad` (`SoilFootprint` or `SoilColliderFootprint`) against `world` without sampling o |

<!-- END GENERATED -->
