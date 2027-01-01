[PhysJS Reference](../../index.md) / [Dynamics](index.md) / LoadAdder

# LoadAdder

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/dynamics/loads.ts:20`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/dynamics/loads.ts#L20)

**Usage**

```ts
type LoadAdder
```

Adds a load to a body's accumulator for the next step.

## Import

```ts
import type { LoadAdder } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type LoadAdder = (world: World, handle: BodyHandle, load: NumericInput) => void;
```

## See Also

[`applyForce`](applyForce.md) · [`applyTorque`](applyTorque.md) · [`getForce`](getForce.md) · [`getTorque`](getTorque.md) · [`resetForces`](resetForces.md) · [`resetTorques`](resetTorques.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/loads.ts#L20`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/dynamics/loads.ts#L20)

<!-- END GENERATED -->
