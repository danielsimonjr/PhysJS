[PhysJS Reference](../../index.md) / [PID Control](index.md) / setPidAxes

# setPidAxes

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/pid.ts:115`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/pid.ts#L115)

**Usage**

```ts
setPidAxes(controller, enabled)
```

Select the axes that the controller drives.

## Import

```ts
import { setPidAxes } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setPidAxes(controller: PidController, enabled: readonly PidAxis[]): void
```

## See Also

[`applyPidCorrection`](applyPidCorrection.md) · [`createPidController`](createPidController.md) · [`PidAxis`](PidAxis.md) · [`PidController`](PidController.md) · [`pidCorrection`](pidCorrection.md) · [`PidGains`](PidGains.md)

## Reference

- [Public API index](../../../API.md)
- [PID Control category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/pid.ts#L115`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/pid.ts#L115)

<!-- END GENERATED -->
