[PhysJS Reference](../../index.md) / [Continuum](index.md) / PlasticHistory

# PlasticHistory

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/plastic.ts:92`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/plastic.ts#L92)

**Usage**

```ts
type PlasticHistory
```

Internal variables retained between plastic load steps.

## Import

```ts
import type { PlasticHistory } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type PlasticHistory =
  | { type: 'truss'; plasticStrain: number; equivalentPlasticStrain: number }
  | (PointHistory & {
      /** Bricks and ten-node cells retain all integration sites in addition to the center diagnostic. */
      readonly points?: readonly PointHistory[];
    });
```

## See Also

[`createPlastic`](createPlastic.md) · [`createSparsePlastic`](createSparsePlastic.md) · [`HexaPlasticHistory`](HexaPlasticHistory.md) · [`HexaPlasticResponse`](HexaPlasticResponse.md) · [`Plastic`](Plastic.md) · [`PlasticElementResponse`](PlasticElementResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/plastic.ts#L92`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/plastic.ts#L92)

<!-- END GENERATED -->
