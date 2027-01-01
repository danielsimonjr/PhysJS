[PhysJS Reference](../../index.md) / [Debug Rendering](index.md) / DebugRenderOptions

# DebugRenderOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/debug-render.ts:25`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/debug-render.ts#L25)

**Usage**

```ts
interface DebugRenderOptions
```

Query filter and optional layer bitmask for `debugRender`.

## Import

```ts
import type { DebugRenderOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface DebugRenderOptions
```

## Public Members

<a id="member-mode"></a>
- `readonly mode?: number` — Bitmask of `DebugRenderMode` flags. Defaults to `DebugRenderMode.DEFAULT`.
<a id="member-flags"></a>
- `readonly flags?: number` — Bitwise OR of QueryFilterFlags, applied alongside the other restrictions.
<a id="member-excludebody"></a>
- `readonly excludeBody?: BodyHandle` — *Unverified: no doc comment*
<a id="member-excludecollider"></a>
- `readonly excludeCollider?: ColliderHandle` — *Unverified: no doc comment*
<a id="member-excludesensors"></a>
- `readonly excludeSensors?: boolean` — *Unverified: no doc comment*
<a id="member-groups"></a>
- `readonly groups?: InteractionGroups` — *Unverified: no doc comment*
<a id="member-types"></a>
- `readonly types?: readonly ("static" | "dynamic" | "kinematic-position" | "kinematic-velocity")[]` — *Unverified: no doc comment*
<a id="member-predicate"></a>
- `readonly predicate?: (handle: ColliderHandle, collider: ColliderRecord) => boolean` — *Unverified: no doc comment*

## See Also

[`DebugRenderBuffers`](DebugRenderBuffers.md) · [`DebugRenderMode`](DebugRenderMode.md)

## Reference

- [Public API index](../../../API.md)
- [Debug Rendering category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/debug-render.ts#L25`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/debug-render.ts#L25)

<!-- END GENERATED -->
