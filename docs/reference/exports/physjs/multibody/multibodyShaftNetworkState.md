[PhysJS Reference](../../index.md) / [Multibody](index.md) / multibodyShaftNetworkState

# multibodyShaftNetworkState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/scene-shafts.ts:103`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/multibody/scene-shafts.ts#L103)

**Usage**

```ts
multibodyShaftNetworkState(network)
```

Device states, summed network reactions on each named link, and instantaneous mesh and bearing losses. Converter and clutch states report separately.

## Import

```ts
import { multibodyShaftNetworkState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function multibodyShaftNetworkState(network: MultibodyShaftNetwork): { torques: Map<string, number>; impulses: Map<string, number>; planetaries: Map<string, PlanetaryState>; clutches: Map<string, ClutchState>; torqueConverters: Map<string, TorqueConverterState>; shaftEngines: Map<string, { enabled: boolean; command: { throttle: number; ignition: boolean; starter: boolean; }; running: boolean; opening: number; positions: number[]; speeds: number[]; relativeSpeed: number; combustionTorque: number; starterTorque: number; lossTorque: number; impulses: number[]; torques: number[]; }>; shaftGearboxes: Map<string, { shiftCount: number; slipWork: number; slipSpeed: number; positions: number[]; speeds: number[]; impulses: number[]; torques: number[]; nominalCapacity: number; packs: { availableSynchronizerTorque: number; temperature: number; wear: number; capacityFactor: number; availableLimits: [number, number]; generatedHeat: number; rejectedHeat: number; storedEnergy: number; gear: number; }[]; enabled: boolean; selector: number | "auto"; gear: number; ratio: number; target: number; phase: "neutral" | "engaged" | "releasing" | "selecting" | "synchronizing" | "engaging"; phaseTime: number; capacity: number; }>; elasticEnergy: number; bearingPower: number; meshDampingPower: number; }
```

## See Also

[`createMultibodyShaftNetwork`](createMultibodyShaftNetwork.md) · [`MultibodyShaftNetwork`](MultibodyShaftNetwork.md) · [`MultibodyShaftNetworkState`](MultibodyShaftNetworkState-type-2.md) · [`setMultibodyShaftClutch`](setMultibodyShaftClutch.md) · [`setMultibodyShaftNetworkEngine`](setMultibodyShaftNetworkEngine.md) · [`setMultibodyShaftNetworkGearbox`](setMultibodyShaftNetworkGearbox.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scene-shafts.ts#L103`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/multibody/scene-shafts.ts#L103)

<!-- END GENERATED -->
