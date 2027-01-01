[PhysJS Reference](../../index.md) / [Dynamics](index.md) / resetTorques

# resetTorques

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/dynamics/loads.ts:64`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/dynamics/loads.ts#L64)

**Usage**

```ts
resetTorques(world, handle)
```

Clears the pending one-step torque accumulator on `body`.

## Import

```ts
import { resetTorques } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function resetTorques(world: World, handle: BodyHandle): void
```

## See Also

[`applyForce`](applyForce.md) · [`applyTorque`](applyTorque.md) · [`getForce`](getForce.md) · [`getTorque`](getTorque.md) · [`LoadAdder`](LoadAdder.md) · [`resetForces`](resetForces.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/loads.ts#L64`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/dynamics/loads.ts#L64)

<!-- END GENERATED -->
