[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfCablePointLoad

# ancfCablePointLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-cable.ts:603`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/ancf-cable.ts#L603)

**Usage**

```ts
ancfCablePointLoad(s, index, t, force)
```

Generalized nodal load doing the work of a world point force at fraction t.

## Import

```ts
import { ancfCablePointLoad } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfCablePointLoad(s: Model, index: number, t: number, force: readonly number[]): Float64Array<ArrayBufferLike>
```

## See Also

[`AncfCable`](AncfCable.md) · [`AncfCableElement`](AncfCableElement.md) · [`AncfCableNode`](AncfCableNode.md) · [`AncfCableOptions`](AncfCableOptions.md) · [`ancfCablePointTorque`](ancfCablePointTorque.md) · [`AncfCableReference`](AncfCableReference.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-cable.ts#L603`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/ancf-cable.ts#L603)

<!-- END GENERATED -->
