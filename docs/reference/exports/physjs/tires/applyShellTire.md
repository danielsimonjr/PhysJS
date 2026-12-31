[PhysJS Reference](../../index.md) / [Tires](index.md) / applyShellTire

# applyShellTire

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/shell-tire.ts:608`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/shell-tire.ts#L608)

**Usage**

```ts
applyShellTire(world, tire, dt, input)
```

Advance the carcass and queue its reactions before one world step of the same duration.

## Import

```ts
import { applyShellTire } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function applyShellTire(world: World, tire: ShellTire, dt: number, input?: ShellTireInput): { force: number[]; torque: number[]; contacts: ShellTireContact[]; kinetic: number; iterations: number; residual: number; }
```

## See Also

[`createShellTire`](createShellTire.md) · [`getShellTireState`](getShellTireState.md) · [`setShellTireState`](setShellTireState.md) · [`ShellSpindle`](ShellSpindle.md) · [`ShellSpindleOptions`](ShellSpindleOptions.md) · [`ShellTire`](ShellTire.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/shell-tire.ts#L608`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/shell-tire.ts#L608)

<!-- END GENERATED -->
