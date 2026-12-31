[PhysJS Reference](../../index.md) / [Continuum](index.md) / cosseratFiberSectionResponse

# cosseratFiberSectionResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/cosserat-fiber.ts:479`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/cosserat-fiber.ts#L479)

**Usage**

```ts
cosseratFiberSectionResponse(section, strain, previous)
```

Update one independent section. Reuse its response only with the same cross section, triangle ordering, quadrature rule and materials.

## Import

```ts
import { cosseratFiberSectionResponse } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function cosseratFiberSectionResponse(section: CosseratFiberSection, strain: readonly number[], previous?: CosseratHistory): CosseratFiberResponse
```

## See Also

[`CosseratFiber`](CosseratFiber.md) · [`CosseratFiberLaw`](CosseratFiberLaw.md) · [`CosseratFiberMaterial`](CosseratFiberMaterial.md) · [`cosseratFiberProperties`](cosseratFiberProperties.md) · [`CosseratFiberResponse`](CosseratFiberResponse.md) · [`CosseratFiberSection`](CosseratFiberSection.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/cosserat-fiber.ts#L479`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/cosserat-fiber.ts#L479)

<!-- END GENERATED -->
