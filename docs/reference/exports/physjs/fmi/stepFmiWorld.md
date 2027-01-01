[PhysJS Reference](../../index.md) / [FMI](index.md) / stepFmiWorld

# stepFmiWorld

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/fmi/coupling.ts:140`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/fmi/coupling.ts#L140)

**Usage**

```ts
stepFmiWorld(world, dt, links, advance)
```

Advance FMUs from the initial pose, then integrate their loads over one rigid step.

## Import

```ts
import { stepFmiWorld } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepFmiWorld(world: World, dt: number, links: readonly Fmi3Coupling[], advance?: typeof step): { loads: { body: BodyHandle; force: number[]; torque: number[]; }[]; time: number; steps: number; terminateSimulation: boolean; }[]
```

## See Also

[`Fmi3Axis`](Fmi3Axis.md) · [`Fmi3BodyPort`](Fmi3BodyPort.md) · [`Fmi3Coupling`](Fmi3Coupling.md) · [`Fmi3Port`](Fmi3Port.md) · [`stepFmi3World`](stepFmi3World.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/coupling.ts#L140`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/fmi/coupling.ts#L140)

<!-- END GENERATED -->
