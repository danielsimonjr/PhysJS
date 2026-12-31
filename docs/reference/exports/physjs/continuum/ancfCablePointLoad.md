[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfCablePointLoad

# ancfCablePointLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-cable.ts:463`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-cable.ts#L463)

**Usage**

```ts
ancfCablePointLoad(s, index, t, force)
```

Generalized nodal load doing the work of a world point force at fraction t.

## Import

```ts
import { ancfCablePointLoad } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function ancfCablePointLoad(s: Model, index: number, t: number, force: readonly number[]): Float64Array<ArrayBufferLike>
```

## See Also

[`AncfCable`](AncfCable.md) · [`AncfCableElement`](AncfCableElement.md) · [`AncfCableNode`](AncfCableNode.md) · [`AncfCableOptions`](AncfCableOptions.md) · [`AncfCableReference`](AncfCableReference.md) · [`ancfCableResponse`](ancfCableResponse.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-cable.ts#L463`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/ancf-cable.ts#L463)

<!-- END GENERATED -->
