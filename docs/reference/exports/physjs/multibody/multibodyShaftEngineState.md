[PhysJS Reference](../../index.md) / [Multibody](index.md) / multibodyShaftEngineState

# multibodyShaftEngineState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/model.ts:646`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/multibody/model.ts#L646)

**Usage**

```ts
multibodyShaftEngineState(m, id)
```

> **Unverified:** no doc comment in source.

## Import

```ts
import { multibodyShaftEngineState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function multibodyShaftEngineState(m: Multibody, id: string): { enabled: boolean; command: { throttle: number; ignition: boolean; starter: boolean; }; running: boolean; opening: number; positions: number[]; speeds: number[]; relativeSpeed: number; combustionTorque: number; starterTorque: number; lossTorque: number; impulses: number[]; torques: number[]; }
```

## See Also

[`createMultibody`](createMultibody.md) · [`Multibody`](Multibody.md) · [`MultibodyBase`](MultibodyBase.md) · [`MultibodyClosure`](MultibodyClosure.md) · [`multibodyClutchState`](multibodyClutchState.md) · [`MultibodyDescriptor`](MultibodyDescriptor.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/model.ts#L646`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/multibody/model.ts#L646)

<!-- END GENERATED -->
