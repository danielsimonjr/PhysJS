[PhysJS Reference](../../index.md) / [PID Control](index.md) / createPidController

# createPidController

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/pid.ts:92`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/pid.ts#L92)

**Usage**

```ts
createPidController(world, body, options)
```

One controller per body. Its plain data can be checkpointed alongside the world.

## Import

```ts
import { createPidController } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function createPidController(world: World, body: BodyHandle, options: PidOptions): PidController
```

## See Also

[`applyPidCorrection`](applyPidCorrection.md) · [`PidAxis`](PidAxis.md) · [`PidController`](PidController.md) · [`pidCorrection`](pidCorrection.md) · [`PidGains`](PidGains.md) · [`PidOptions`](PidOptions.md)

## Reference

- [Public API index](../../../API.md)
- [PID Control category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/pid.ts#L92`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/pid.ts#L92)

<!-- END GENERATED -->
