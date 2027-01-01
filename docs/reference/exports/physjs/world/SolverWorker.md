[PhysJS Reference](../../index.md) / [World](index.md) / SolverWorker

# SolverWorker

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/world/parallel.ts:34`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/parallel.ts#L34)

**Usage**

```ts
type SolverWorker
```

A dedicated Worker or MessagePort using either web or Node messaging.

## Import

```ts
import type { SolverWorker } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type SolverWorker = { postMessage(value: PhysicsJob): void } & (
  | {
      addEventListener(type: 'message', fn: MessageReceiver): void;
      removeEventListener(type: 'message', fn: MessageReceiver): void;
    }
  | {
      on(type: 'message' | 'error' | 'exit', fn: Receiver): unknown;
      off(type: 'message' | 'error' | 'exit', fn: Receiver): unknown;
    }
);
```

## See Also

[`createParallelStepper`](createParallelStepper.md) · [`ParallelOptions`](ParallelOptions.md) · [`PhysicsJob`](PhysicsJob.md) · [`PhysicsResult`](PhysicsResult.md) · [`runPhysicsJob`](runPhysicsJob.md) · [`SolverReport`](SolverReport.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/parallel.ts#L34`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/world/parallel.ts#L34)

<!-- END GENERATED -->
