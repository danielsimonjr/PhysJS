[PhysJS Reference](../../index.md) / [Continuum](index.md) / cosseratSectionResponse

# cosseratSectionResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/cosserat.ts:350`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/cosserat.ts#L350)

**Usage**

```ts
cosseratSectionResponse(rigidity, strain, plasticity, previous)
```

Update an independent section. Pass the previous response as history to continue a path.

## Import

```ts
import { cosseratSectionResponse } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function cosseratSectionResponse(rigidity: readonly number[] | CosseratMatrix, strain: readonly number[], plasticity?: CosseratPlasticity, previous?: CosseratHistory): CosseratResponse
```

## See Also

[`CosseratBeam`](CosseratBeam.md) · [`CosseratDamping`](CosseratDamping.md) · [`CosseratHistory`](CosseratHistory.md) · [`CosseratMatrix`](CosseratMatrix.md) · [`CosseratPlasticity`](CosseratPlasticity.md) · [`CosseratResponse`](CosseratResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/cosserat.ts#L350`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/cosserat.ts#L350)

<!-- END GENERATED -->
