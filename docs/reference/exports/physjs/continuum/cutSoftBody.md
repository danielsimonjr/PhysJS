[PhysJS Reference](../../index.md) / [Continuum](index.md) / cutSoftBody

# cutSoftBody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/soft-cut.ts:116`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/soft-cut.ts#L116)

**Usage**

```ts
cutSoftBody(s, blade)
```

Cut across existing edges in world space. Blade endpoints count. Edges touching only at a particle or lying in the blade plane are left intact.

## Import

```ts
import { cutSoftBody } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function cutSoftBody(s: SoftBody, blade: readonly NumericInput[]): SoftTear
```

## See Also

[`softBlade`](softBlade.md) · [`softPieces`](softPieces.md) · [`SoftTear`](SoftTear.md) · [`tearSoftEdges`](tearSoftEdges.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/soft-cut.ts#L116`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/soft-cut.ts#L116)

<!-- END GENERATED -->
