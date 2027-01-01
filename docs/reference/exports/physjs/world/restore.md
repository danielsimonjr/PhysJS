[PhysJS Reference](../../index.md) / [World](index.md) / restore

# restore

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/snapshot.ts:311`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/snapshot.ts#L311)

**Usage**

```ts
restore(world, data)
```

Puts `world` back into the state recorded by `snapshot`. Throws a `RangeError` for a snapshot of another format, body layout, dimension or integrator, or one that does not decode.

## Import

```ts
import { restore } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function restore(world: World, data: ArrayBuffer | Uint8Array): void
```

## See Also

[`checksum`](checksum.md) · [`snapshot`](snapshot.md) · [`SNAPSHOT_FORMAT`](SNAPSHOT_FORMAT.md) · [`ActiveContact`](ActiveContact.md) · [`addBody`](addBody.md) · [`addChain`](addChain.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/snapshot.ts#L311`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/snapshot.ts#L311)

<!-- END GENERATED -->
