[PhysJS Reference](../../index.md) / [Continuum](index.md) / LayeredShellElement

# LayeredShellElement

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/laminate.ts:23`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/laminate.ts#L23)

**Usage**

```ts
interface LayeredShellElement
```

Shell element with a stack of material layers.

## Import

```ts
import type { LayeredShellElement } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
interface LayeredShellElement
```

## Public Members

<a id="member-nodes"></a>
- `readonly nodes: readonly number[]` — *Unverified: no doc comment*
<a id="member-layers"></a>
- `readonly layers: readonly ShellLayer[]` — Perfectly bonded plies, from local negative Z to positive Z.
<a id="member-pressure"></a>
- `readonly pressure?: number` — Uniform pressure in Pa along the positive local normal.

## See Also

[`ShellLayer`](ShellLayer.md) · [`ShellLayerFace`](ShellLayerFace.md) · [`ShellLayerResponse`](ShellLayerResponse.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/laminate.ts#L23`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/laminate.ts#L23)

<!-- END GENERATED -->
