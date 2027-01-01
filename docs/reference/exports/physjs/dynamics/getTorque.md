[PhysJS Reference](../../index.md) / [Dynamics](index.md) / getTorque

# getTorque

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/loads.ts:60`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/dynamics/loads.ts#L60)

**Usage**

```ts
getTorque(world, handle)
```

Reads the pending one-step torque accumulator, N m (`[tz]` in 2-D).

## Import

```ts
import { getTorque } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getTorque(world: World, handle: BodyHandle): number[]
```

## See Also

[`applyForce`](applyForce.md) · [`applyTorque`](applyTorque.md) · [`getForce`](getForce.md) · [`LoadAdder`](LoadAdder.md) · [`resetForces`](resetForces.md) · [`resetTorques`](resetTorques.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/loads.ts#L60`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/dynamics/loads.ts#L60)

<!-- END GENERATED -->
