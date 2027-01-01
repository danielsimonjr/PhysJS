[PhysJS Reference](../../index.md) / [Multibody](index.md) / MultibodyShaftDevices

# MultibodyShaftDevices

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/multibody/model.ts:667`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/multibody/model.ts#L667)

**Usage**

```ts
type MultibodyShaftDevices
```

Named shaft devices shared by local models and multi-tree transmissions.

## Import

```ts
import type { MultibodyShaftDevices } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type MultibodyShaftDevices = Pick<
  MultibodyDescriptor,
  'planetaries' | 'clutches' | 'torqueConverters' | 'shaftEngines' | 'shaftGearboxes'
>;
```

## See Also

[`createMultibody`](createMultibody.md) · [`Multibody`](Multibody.md) · [`MultibodyBase`](MultibodyBase.md) · [`MultibodyClosure`](MultibodyClosure.md) · [`multibodyClutchState`](multibodyClutchState.md) · [`MultibodyDescriptor`](MultibodyDescriptor.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/model.ts#L667`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/multibody/model.ts#L667)

<!-- END GENERATED -->
