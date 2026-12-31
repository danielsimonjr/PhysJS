[PhysJS Reference](../../index.md) / [World](index.md) / snapshot

# snapshot

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/snapshot.ts:263`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/snapshot.ts#L263)

**Usage**

```ts
snapshot(world)
```

The whole world as bytes.

## Import

```ts
import { snapshot } from '@danielsimonjr/physjs';
```

## Details

- ```ts const saved = snapshot(world); step(world, dt); // ... restore(world, saved); // back to the saved state, exactly ```

### TypeScript signatures

```ts
function snapshot(world: World): ArrayBuffer
```

## See Also

[`checksum`](checksum.md) · [`restore`](restore.md) · [`SNAPSHOT_FORMAT`](SNAPSHOT_FORMAT.md) · [`ActiveContact`](ActiveContact.md) · [`addBody`](addBody.md) · [`addChain`](addChain.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/snapshot.ts#L263`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/world/snapshot.ts#L263)

<!-- END GENERATED -->
