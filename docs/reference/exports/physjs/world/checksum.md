[PhysJS Reference](../../index.md) / [World](index.md) / checksum

# checksum

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/snapshot.ts:335`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/snapshot.ts#L335)

**Usage**

```ts
checksum(world)
```

32-bit FNV-1a of the world's physical state, as 8 hex digits. Equal physical worlds give equal checksums regardless of host `userData`.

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
- Source [`functions/src/world/snapshot.ts#L335`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/world/snapshot.ts#L335)

<!-- END GENERATED -->
