[PhysJS Reference](../../index.md) / [Multibody](index.md) / multibodyShaftEngineState

# multibodyShaftEngineState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/model.ts:646`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/multibody/model.ts#L646)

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
- Source [`functions/src/multibody/model.ts#L646`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/multibody/model.ts#L646)

<!-- END GENERATED -->
