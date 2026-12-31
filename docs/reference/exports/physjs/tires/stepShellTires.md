[PhysJS Reference](../../index.md) / [Tires](index.md) / stepShellTires

# stepShellTires

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/shell-tire.ts:644`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/shell-tire.ts#L644)

**Usage**

```ts
stepShellTires(world, dt, batch, options)
```

Advance all mounted shells and the rigid world by one coupled interval. Tread loads use the entering geometry and velocities. The end pose of each spindle includes the response of the shell, road, drive, joints and contacts. A failed trial or coupling iteration leaves the world and tires untouched.

## Import

```ts
import { stepShellTires } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepShellTires(world: World, dt: number, batch: readonly ShellSpindle[], options?: ShellSpindleOptions): { iterations: number; residual: number; reports: { driveTorque: number; driveWork: number; error: number; force: number[]; torque: number[]; contacts: ShellTireContact[]; kinetic: number; iterations: number; residual: number; }[]; }
```

## See Also

[`applyShellTire`](applyShellTire.md) · [`createShellTire`](createShellTire.md) · [`getShellTireState`](getShellTireState.md) · [`setShellTireState`](setShellTireState.md) · [`ShellSpindle`](ShellSpindle.md) · [`ShellSpindleOptions`](ShellSpindleOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/shell-tire.ts#L644`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/shell-tire.ts#L644)

<!-- END GENERATED -->
