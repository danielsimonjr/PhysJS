[PhysJS Reference](../../index.md) / [PID Control](index.md) / resetPidIntegrals

# resetPidIntegrals

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/pid.ts:132`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/pid.ts#L132)

**Usage**

```ts
resetPidIntegrals(controller, selected)
```

Clear accumulated integral errors.

## Import

```ts
import { resetPidIntegrals } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function resetPidIntegrals(controller: PidController, selected?: readonly PidAxis[]): void
```

## See Also

[`applyPidCorrection`](applyPidCorrection.md) · [`createPidController`](createPidController.md) · [`PidAxis`](PidAxis.md) · [`PidController`](PidController.md) · [`pidCorrection`](pidCorrection.md) · [`PidGains`](PidGains.md)

## Reference

- [Public API index](../../../API.md)
- [PID Control category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/pid.ts#L132`](https://github.com/danielsimonjr/PhysJS/blob/a02c4932ce5874a1822891af725310a9201aed90/functions/src/pid.ts#L132)

<!-- END GENERATED -->
