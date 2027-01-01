[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepAncfCable

# stepAncfCable

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-cable.ts:1134`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-cable.ts#L1134)

**Usage**

```ts
stepAncfCable(s, dt, options?)
```

Advance a cable with the full consistent mass matrix and backward Euler.

## Import

```ts
import { stepAncfCable } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepAncfCable(s: AncfCable, dt: number, options?: SolidSolverOptions): SolidSolveResult
```

## See Also

[`AncfCable`](AncfCable.md) · [`AncfCableElement`](AncfCableElement.md) · [`AncfCableNode`](AncfCableNode.md) · [`AncfCableOptions`](AncfCableOptions.md) · [`ancfCablePointLoad`](ancfCablePointLoad.md) · [`ancfCablePointTorque`](ancfCablePointTorque.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-cable.ts#L1134`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/ancf-cable.ts#L1134)

<!-- END GENERATED -->
