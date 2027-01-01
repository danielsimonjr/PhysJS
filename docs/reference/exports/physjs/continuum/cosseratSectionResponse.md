[PhysJS Reference](../../index.md) / [Continuum](index.md) / cosseratSectionResponse

# cosseratSectionResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/cosserat.ts:350`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/cosserat.ts#L350)

**Usage**

```ts
cosseratSectionResponse(rigidity, strain, plasticity?, previous?)
```

Update an independent section. Pass the previous response as history to continue a path.

## Import

```ts
import { cosseratSectionResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function cosseratSectionResponse(rigidity: readonly number[] | CosseratMatrix, strain: readonly number[], plasticity?: CosseratPlasticity, previous?: CosseratHistory): CosseratResponse
```

## See Also

[`CosseratBeam`](CosseratBeam.md) · [`CosseratDamping`](CosseratDamping.md) · [`CosseratHistory`](CosseratHistory.md) · [`CosseratMatrix`](CosseratMatrix.md) · [`CosseratPlasticity`](CosseratPlasticity.md) · [`CosseratResponse`](CosseratResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/cosserat.ts#L350`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/continuum/cosserat.ts#L350)

<!-- END GENERATED -->
