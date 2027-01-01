[PhysJS Reference](../../index.md) / [Dynamics](index.md) / getForce

# getForce

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/loads.ts:58`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/loads.ts#L58)

**Usage**

```ts
getForce(world, handle)
```

Reads the pending one-step force accumulator, N (`[fx, fy]` in 2-D).

## Import

```ts
import { getForce } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getForce(world: World, handle: BodyHandle): number[]
```

## See Also

[`applyForce`](applyForce.md) · [`applyTorque`](applyTorque.md) · [`getTorque`](getTorque.md) · [`LoadAdder`](LoadAdder.md) · [`resetForces`](resetForces.md) · [`resetTorques`](resetTorques.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/loads.ts#L58`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/dynamics/loads.ts#L58)

<!-- END GENERATED -->
