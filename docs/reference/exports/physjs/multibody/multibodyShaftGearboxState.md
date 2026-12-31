[PhysJS Reference](../../index.md) / [Multibody](index.md) / multibodyShaftGearboxState

# multibodyShaftGearboxState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/model.ts:660`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/multibody/model.ts#L660)

**Usage**

```ts
multibodyShaftGearboxState(m, id)
```

> **Unverified:** no doc comment in source.

## Import

```ts
import { multibodyShaftGearboxState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function multibodyShaftGearboxState(m: Multibody, id: string): { shiftCount: number; slipWork: number; slipSpeed: number; positions: number[]; speeds: number[]; impulses: number[]; torques: number[]; nominalCapacity: number; packs: { availableSynchronizerTorque: number; temperature: number; wear: number; capacityFactor: number; availableLimits: [number, number]; generatedHeat: number; rejectedHeat: number; storedEnergy: number; gear: number; }[]; enabled: boolean; selector: number | "auto"; gear: number; ratio: number; target: number; phase: "neutral" | "engaged" | "releasing" | "selecting" | "synchronizing" | "engaging"; phaseTime: number; capacity: number; }
```

## See Also

[`createMultibody`](createMultibody.md) · [`Multibody`](Multibody.md) · [`MultibodyBase`](MultibodyBase.md) · [`MultibodyClosure`](MultibodyClosure.md) · [`multibodyClutchState`](multibodyClutchState.md) · [`MultibodyDescriptor`](MultibodyDescriptor.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/model.ts#L660`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/multibody/model.ts#L660)

<!-- END GENERATED -->
