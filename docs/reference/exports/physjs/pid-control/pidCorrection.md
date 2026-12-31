[PhysJS Reference](../../index.md) / [PID Control](index.md) / pidCorrection

# pidCorrection

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/pid.ts:214`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/pid.ts#L214)

**Usage**

```ts
pidCorrection(world, controller, target, dt)
```

Sample once and accumulate error without changing the body.

## Import

```ts
import { pidCorrection } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function pidCorrection(world: World, controller: PidController, target: PidTarget, dt: number): { linear: number[]; angular: number[]; }
```

## See Also

[`applyPidCorrection`](applyPidCorrection.md) · [`createPidController`](createPidController.md) · [`PidAxis`](PidAxis.md) · [`PidController`](PidController.md) · [`PidGains`](PidGains.md) · [`PidOptions`](PidOptions.md)

## Reference

- [Public API index](../../../API.md)
- [PID Control category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/pid.ts#L214`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/pid.ts#L214)

<!-- END GENERATED -->
