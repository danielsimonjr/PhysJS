[PhysJS Reference](../../index.md) / [PID Control](index.md) / applyPidCorrection

# applyPidCorrection

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/pid.ts:224`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/pid.ts#L224)

**Usage**

```ts
applyPidCorrection(world, controller, target, dt)
```

Sample once, accumulate error and add the correction to the current velocities.

## Import

```ts
import { applyPidCorrection } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function applyPidCorrection(world: World, controller: PidController, target: PidTarget, dt: number): { linear: number[]; angular: number[]; }
```

## See Also

[`createPidController`](createPidController.md) · [`PidAxis`](PidAxis.md) · [`PidController`](PidController.md) · [`pidCorrection`](pidCorrection.md) · [`PidGains`](PidGains.md) · [`PidOptions`](PidOptions.md)

## Reference

- [Public API index](../../../API.md)
- [PID Control category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/pid.ts#L224`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/pid.ts#L224)

<!-- END GENERATED -->
