[PhysJS Reference](../../index.md) / Soil & Terramechanics

# Soil & Terramechanics

<!-- BEGIN GENERATED (api-docs-gen) -->

28 public exports in category **Soil & Terramechanics**.

| Export | Kind | Description |
| --- | --- | --- |
| [`applySoil`](applySoil.md) | function | Apply body-local footprints in one batch, immediately before the matching 3D world step. |
| [`BulldozingOptions`](BulldozingOptions.md) | interface | Settings for the flow of displaced soil. |
| [`createSoil`](createSoil.md) | function | Validate the inputs and initialize the soil grid. |
| [`PrescribedFootprint`](PrescribedFootprint.md) | interface | Horizontal bottom surface with prescribed world center, velocity and angular velocity. |
| [`previewSoil`](previewSoil.md) | function | Evaluate a hypothetical body-local batch without modifying the terrain or world. |
| [`previewSoilWheels`](previewSoilWheels.md) | function | Evaluate one complete batch of rotating cylinder treads without advancing the grid. |
| [`Soil`](Soil.md) | interface | Current state of the deformable terrain. |
| [`SoilColliderFootprint`](SoilColliderFootprint.md) | interface | Use the exposed underside of a union of physical colliders for soil contact. |
| [`soilComposition`](soilComposition.md) | function | Material volume fractions at `(x, z)` in palette order, or `undefined` outside the grid. |
| [`SoilContact`](SoilContact.md) | interface | Interaction between a collider and the soil. |
| [`SoilContactShear`](SoilContactShear.md) | interface | Alternate shear law over the specified fraction of the contact area. |
| [`SoilFootprint`](SoilFootprint.md) | interface | Bottom surface in body coordinates. Velocity adds local tread motion to rigid motion. |
| [`soilHeight`](soilHeight.md) | function | Return the height at a grid location or undefined outside the grid. |
| [`SoilLayer`](SoilLayer.md) | type | A boundary in metres below the local reference elevation. The deeper material applies at the boundary and down to the next boundary. |
| [`SoilLoad`](SoilLoad.md) | type | Load applied to the soil. |
| [`SoilMaterial`](SoilMaterial.md) | interface | Properties of a vertical soil column. |
| [`soilMaterialIndex`](soilMaterialIndex.md) | function | Palette index at a specified depth or the current deformed surface. |
| [`SoilMixingOptions`](SoilMixingOptions.md) | interface | Controls for vertical inter-layer mixing and horizontal spoil composition transport. |
| [`SoilOptions`](SoilOptions.md) | interface | Soil grid and material settings. |
| [`soilPressure`](soilPressure.md) | function | Pressure in Pa for one homogeneous material at total depth below the initial surface. Upward velocity unloads the soil. |
| [`soilPressureAt`](soilPressureAt.md) | function | Pressure in Pa under a trial tool at column (x,z), using its layers and rut. |
| [`soilSample`](soilSample.md) | function | Read the local soil state when the point lies inside the grid. |
| [`SoilSample`](SoilSample-interface-2.md) | interface | Local measurement of the soil state. |
| [`soilUnloadedHeight`](soilUnloadedHeight.md) | function | Rebounded elevation after elastic unloading, including permanent ruts and transported soil. |
| [`SoilWheel`](SoilWheel.md) | interface | World-space cylinder with prescribed velocity and rotation. |
| [`stepSoil`](stepSoil.md) | function | Advance one batch of prescribed rectangular footprints. Pass [] to unload the grid. |
| [`stepSoilWheels`](stepSoilWheels.md) | function | Advance the terrain once for all rotating cylinder treads. An optional validator may reject the loads by throwing before the grid commits. I |
| [`validateSoilLoads`](validateSoilLoads.md) | function | Validate geometry and body bindings without sampling the grid. |

<!-- END GENERATED -->
