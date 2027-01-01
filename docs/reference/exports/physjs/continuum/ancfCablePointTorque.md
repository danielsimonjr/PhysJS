[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfCablePointTorque

# ancfCablePointTorque

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-cable.ts:612`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/ancf-cable.ts#L612)

**Usage**

```ts
ancfCablePointTorque(s, index, t, torque)
```

Generalized nodal load doing the work of an axial point torque (N m) at fraction t on a 7-DOF torsional cable.

## Import

```ts
import { ancfCablePointTorque } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfCablePointTorque(s: Model, index: number, t: number, torque: number): Float64Array<ArrayBufferLike>
```

## See Also

[`AncfCable`](AncfCable.md) · [`AncfCableElement`](AncfCableElement.md) · [`AncfCableNode`](AncfCableNode.md) · [`AncfCableOptions`](AncfCableOptions.md) · [`ancfCablePointLoad`](ancfCablePointLoad.md) · [`AncfCableReference`](AncfCableReference.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-cable.ts#L612`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/ancf-cable.ts#L612)

<!-- END GENERATED -->
