[PhysJS Reference](../../index.md) / [World](index.md) / SolverWorker

# SolverWorker

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/world/parallel.ts:33`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/parallel.ts#L33)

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
- Source [`functions/src/world/parallel.ts#L33`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/parallel.ts#L33)

<!-- END GENERATED -->
