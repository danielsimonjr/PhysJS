[PhysJS Reference](../../index.md) / [Scenarios](index.md) / Scenario

# Scenario

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/scenario.ts:279`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/scenario.ts#L279)

**Usage**

```ts
interface Scenario
```

Portable description of the simulation scene.

## Import

```ts
import type { Scenario } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Scenario
```

## Public Members

<a id="member-reduced"></a>
- `readonly reduced?: ScenarioReduced` — Independently assembled reduced mechanisms sharing the rigid world.
<a id="member-version"></a>
- `readonly version: 1` — *Unverified: no doc comment*
<a id="member-world"></a>
- `readonly world: Omit<WorldOptions, "initialBodyCapacity">` — *Unverified: no doc comment*
<a id="member-assets"></a>
- `readonly assets: readonly ScenarioAsset[]` — *Unverified: no doc comment*
<a id="member-instances"></a>
- `readonly instances: readonly ScenarioInstance[]` — *Unverified: no doc comment*
<a id="member-voxellinks"></a>
- `readonly voxelLinks?: readonly ScenarioVoxelLink[]` — *Unverified: no doc comment*
<a id="member-joints"></a>
- `readonly joints?: readonly ScenarioJoint[]` — *Unverified: no doc comment*
<a id="member-planetaries"></a>
- `readonly planetaries?: readonly PlanetaryDescriptor<string>[]` — Ports refer to named rotary joints.
<a id="member-clutches"></a>
- `readonly clutches?: readonly ClutchDescriptor<string>[]` — *Unverified: no doc comment*
<a id="member-shaftgearboxes"></a>
- `readonly shaftGearboxes?: readonly ShaftGearboxDescriptor<string>[]` — *Unverified: no doc comment*
<a id="member-shaftengines"></a>
- `readonly shaftEngines?: readonly ShaftEngineDescriptor<string>[]` — *Unverified: no doc comment*
<a id="member-torqueconverters"></a>
- `readonly torqueConverters?: readonly TorqueConverterDescriptor<string>[]` — *Unverified: no doc comment*
<a id="member-controllers"></a>
- `readonly controllers?: readonly ScenarioController[]` — *Unverified: no doc comment*
<a id="member-hydraulics"></a>
- `readonly hydraulics?: readonly ScenarioHydraulic[]` — *Unverified: no doc comment*
<a id="member-hydrauliclinks"></a>
- `readonly hydraulicLinks?: readonly HydraulicLink<string>[]` — Bidirectional connections between named cylinder chambers.
<a id="member-hydraulicrail"></a>
- `readonly hydraulicRail?: HydraulicRail` — One shared pressure line feeding all named actuators.
<a id="member-hydraulicmachines"></a>
- `readonly hydraulicMachines?: readonly ScenarioHydraulicMachine[]` — Positive-displacement machines between the rail and tank.
<a id="member-shelltires"></a>
- `readonly shellTires?: readonly ScenarioShellTire[]` — *Unverified: no doc comment*
<a id="member-softbodies"></a>
- `readonly softBodies?: readonly ScenarioSoftBody[]` — *Unverified: no doc comment*
<a id="member-softskins"></a>
- `readonly softSkins?: readonly ScenarioSoftSkin[]` — *Unverified: no doc comment*
<a id="member-softclusters"></a>
- `readonly softClusters?: readonly ScenarioSoftCluster[]` — *Unverified: no doc comment*
<a id="member-softclusterjoints"></a>
- `readonly softClusterJoints?: readonly ScenarioSoftClusterJoint[]` — *Unverified: no doc comment*
<a id="member-soils"></a>
- `readonly soils?: readonly ScenarioSoil[]` — *Unverified: no doc comment*
<a id="member-fluid"></a>
- `readonly fluid?: { readonly options: FluidOptions; readonly boundaries: readonly FluidBoundary<string>[]; }` — A single SPH medium with moving or fixed surfaces identified by body name.

## See Also

[`applyScenarioHydraulic`](applyScenarioHydraulic.md) · [`createScenario`](createScenario.md) · [`getScenarioChain`](getScenarioChain.md) · [`getScenarioVoxelGrid`](getScenarioVoxelGrid.md) · [`LoadedController`](LoadedController.md) · [`LoadedHydraulic`](LoadedHydraulic.md)

## Reference

- [Public API index](../../../API.md)
- [Scenarios category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/scenario.ts#L279`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/scenario.ts#L279)

<!-- END GENERATED -->
