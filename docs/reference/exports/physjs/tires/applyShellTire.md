[PhysJS Reference](../../index.md) / [Tires](index.md) / applyShellTire

# applyShellTire

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/shell-tire.ts:608`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/shell-tire.ts#L608)

**Usage**

```ts
applyShellTire(world, tire, dt, input)
```

Advance the carcass and queue its reactions before one world step of the same duration.

## Import

```ts
import { applyShellTire } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function applyShellTire(world: World, tire: ShellTire, dt: number, input?: ShellTireInput): { force: number[]; torque: number[]; contacts: ShellTireContact[]; kinetic: number; iterations: number; residual: number; }
```

## See Also

[`createShellTire`](createShellTire.md) · [`getShellTireState`](getShellTireState.md) · [`setShellTireState`](setShellTireState.md) · [`ShellSpindle`](ShellSpindle.md) · [`ShellSpindleOptions`](ShellSpindleOptions.md) · [`ShellTire`](ShellTire.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/shell-tire.ts#L608`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/shell-tire.ts#L608)

<!-- END GENERATED -->
