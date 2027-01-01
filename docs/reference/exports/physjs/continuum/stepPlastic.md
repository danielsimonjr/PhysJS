[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepPlastic

# stepPlastic

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/plastic.ts:567`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/plastic.ts#L567)

**Usage**

```ts
stepPlastic(s, dt, options?)
```

Backward Euler dynamics with rate-independent plastic flow and constant applied loads.

## Import

```ts
import { stepPlastic } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepPlastic(s: Plastic, dt: number, options?: SolidSolverOptions): SolidSolveResult
```

## See Also

[`createPlastic`](createPlastic.md) · [`createSparsePlastic`](createSparsePlastic.md) · [`HexaPlasticHistory`](HexaPlasticHistory.md) · [`HexaPlasticResponse`](HexaPlasticResponse.md) · [`Plastic`](Plastic.md) · [`PlasticElementResponse`](PlasticElementResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/plastic.ts#L567`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/plastic.ts#L567)

<!-- END GENERATED -->
