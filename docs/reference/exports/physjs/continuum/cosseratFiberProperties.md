[PhysJS Reference](../../index.md) / [Continuum](index.md) / cosseratFiberProperties

# cosseratFiberProperties

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/cosserat-fiber.ts:232`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/cosserat-fiber.ts#L232)

**Usage**

```ts
cosseratFiberProperties(section, density)
```

Section data for a spatial member with the specified uniform mass density. Use the same mesh for elasticity and mass by spreading the return value.

## Import

```ts
import { cosseratFiberProperties } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function cosseratFiberProperties(section: CosseratFiberSection, density: number): BeamSectionProperties & { cosserat: { fiberSection: CosseratFiberSection; }; }
```

## See Also

[`CosseratFiber`](CosseratFiber.md) · [`CosseratFiberLaw`](CosseratFiberLaw.md) · [`CosseratFiberMaterial`](CosseratFiberMaterial.md) · [`CosseratFiberResponse`](CosseratFiberResponse.md) · [`CosseratFiberSection`](CosseratFiberSection.md) · [`cosseratFiberSectionResponse`](cosseratFiberSectionResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/cosserat-fiber.ts#L232`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/cosserat-fiber.ts#L232)

<!-- END GENERATED -->
