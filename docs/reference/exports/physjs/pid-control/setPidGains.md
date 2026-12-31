[PhysJS Reference](../../index.md) / [PID Control](index.md) / setPidGains

# setPidGains

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/pid.ts:120`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/pid.ts#L120)

**Usage**

```ts
setPidGains(controller, settings, selected)
```

Replace gains and caps on the selected axes, preserving the integral.

## Import

```ts
import { setPidGains } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function setPidGains(controller: PidController, settings: PidGains, selected?: readonly PidAxis[]): void
```

## See Also

[`applyPidCorrection`](applyPidCorrection.md) · [`createPidController`](createPidController.md) · [`PidAxis`](PidAxis.md) · [`PidController`](PidController.md) · [`pidCorrection`](pidCorrection.md) · [`PidGains`](PidGains.md)

## Reference

- [Public API index](../../../API.md)
- [PID Control category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/pid.ts#L120`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/pid.ts#L120)

<!-- END GENERATED -->
