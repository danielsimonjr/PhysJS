[PhysJS Reference](../../index.md) / [Diagnostics](index.md) / debugRender

# debugRender

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/diagnostics.ts:554`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/diagnostics.ts#L554)

**Usage**

```ts
debugRender(world, options)
```

Return independent packed line segments and RGBA colours for the current scene. Disabled geometry stays visible in grey. Use a pure query predicate and optional `DebugRenderMode` flags.

## Import

```ts
import { debugRender } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function debugRender(world: World, options?: DebugRenderOptions): DebugRenderBuffers
```

## See Also

[`createRecording`](createRecording.md) · [`debugDraw`](debugDraw.md) · [`DebugDrawCallbacks`](DebugDrawCallbacks.md) · [`DebugVector`](DebugVector.md) · [`RecordedFrame`](RecordedFrame.md) · [`recordFrame`](recordFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Diagnostics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/diagnostics.ts#L554`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/diagnostics.ts#L554)

<!-- END GENERATED -->
