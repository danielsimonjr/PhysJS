[PhysJS Reference](../../index.md) / [World](index.md) / checksum

# checksum

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/snapshot.ts:292`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/snapshot.ts#L292)

**Usage**

```ts
checksum(world)
```

32-bit FNV-1a of the world's snapshot, as 8 hex digits. Equal worlds give equal checksums.

## Import

```ts
import { checksum } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function checksum(world: World): string
```

## See Also

[`restore`](restore.md) · [`snapshot`](snapshot.md) · [`SNAPSHOT_FORMAT`](SNAPSHOT_FORMAT.md) · [`ActiveContact`](ActiveContact.md) · [`addBody`](addBody.md) · [`addChain`](addChain.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/snapshot.ts#L292`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/snapshot.ts#L292)

<!-- END GENERATED -->
