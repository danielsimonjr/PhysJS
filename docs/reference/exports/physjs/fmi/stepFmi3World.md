[PhysJS Reference](../../index.md) / [FMI](index.md) / stepFmi3World

# stepFmi3World

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/coupling.ts:140`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/fmi/coupling.ts#L140)

**Usage**

```ts
stepFmi3World(world, dt, links, advance)
```

Advance FMUs from the initial pose, then integrate their loads over one rigid step.

## Import

```ts
import { stepFmi3World } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepFmi3World(world: World, dt: number, links: readonly Fmi3Coupling[], advance?: typeof step): { loads: { body: BodyHandle; force: number[]; torque: number[]; }[]; time: number; steps: number; terminateSimulation: boolean; }[]
```

## See Also

[`Fmi3Axis`](Fmi3Axis.md) · [`Fmi3BodyPort`](Fmi3BodyPort.md) · [`Fmi3Coupling`](Fmi3Coupling.md) · [`Fmi3Port`](Fmi3Port.md) · [`stepFmiWorld`](stepFmiWorld.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/coupling.ts#L140`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/fmi/coupling.ts#L140)

<!-- END GENERATED -->
