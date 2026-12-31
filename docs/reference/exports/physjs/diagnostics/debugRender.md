[PhysJS Reference](../../index.md) / [Diagnostics](index.md) / debugRender

# debugRender

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/diagnostics.ts:472`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/diagnostics.ts#L472)

**Usage**

```ts
debugRender(world, filter)
```

Return independent packed line segments and RGBA colours for the current scene. Disabled geometry stays visible in grey. Use a pure query predicate.

## Import

```ts
import { debugRender } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
function debugRender(world: World, filter?: QueryFilter): DebugRenderBuffers
```

## See Also

[`createRecording`](createRecording.md) · [`debugDraw`](debugDraw.md) · [`DebugDrawCallbacks`](DebugDrawCallbacks.md) · [`DebugVector`](DebugVector.md) · [`RecordedFrame`](RecordedFrame.md) · [`recordFrame`](recordFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Diagnostics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/diagnostics.ts#L472`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/diagnostics.ts#L472)

<!-- END GENERATED -->
