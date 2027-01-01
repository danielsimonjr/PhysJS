[PhysJS Reference](../../index.md) / [Joints](index.md) / getClutchState

# getClutchState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/clutch.ts:179`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/joints/clutch.ts#L179)

**Usage**

```ts
getClutchState(world, id)
```

Read the current slip and signed reactions of both ports, including ground.

## Import

```ts
import { getClutchState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getClutchState(world: World, id: string): ClutchState
```

## See Also

[`addClutch`](addClutch.md) · [`ClutchDescriptor`](ClutchDescriptor.md) · [`ClutchSettings`](ClutchSettings.md) · [`ClutchState`](ClutchState.md) · [`removeClutch`](removeClutch.md) · [`setClutch`](setClutch.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/clutch.ts#L179`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/joints/clutch.ts#L179)

<!-- END GENERATED -->
