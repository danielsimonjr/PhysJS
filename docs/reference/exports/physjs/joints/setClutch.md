[PhysJS Reference](../../index.md) / [Joints](index.md) / setClutch

# setClutch

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/joints/clutch.ts:160`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/joints/clutch.ts#L160)

**Usage**

```ts
setClutch(world, id, settings)
```

Set the capacity atomically. Re-engagement never imposes an angle target.

## Import

```ts
import { setClutch } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setClutch(world: World, id: string, settings: ClutchSettings): void
```

## See Also

[`addClutch`](addClutch.md) · [`ClutchDescriptor`](ClutchDescriptor.md) · [`ClutchSettings`](ClutchSettings.md) · [`ClutchState`](ClutchState.md) · [`getClutchState`](getClutchState.md) · [`removeClutch`](removeClutch.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/clutch.ts#L160`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/joints/clutch.ts#L160)

<!-- END GENERATED -->
