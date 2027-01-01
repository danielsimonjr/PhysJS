[PhysJS Reference](../../index.md) / [Diagnostics](index.md) / DebugDrawCallbacks

# DebugDrawCallbacks

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/diagnostics.ts:260`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/diagnostics.ts#L260)

**Usage**

```ts
interface DebugDrawCallbacks
```

Callbacks that receive the diagnostic geometry.

## Import

```ts
import type { DebugDrawCallbacks } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface DebugDrawCallbacks
```

## Public Members

<a id="member-body"></a>
- `body?(body: BodyHandle, type: BodyTypeName, position: DebugVector, rotation: DebugVector, sleeping: boolean): void` — Positions and lines are always world xyz, rotations are wxyz.
<a id="member-shape"></a>
- `shape?(handle: ColliderHandle, shape: ShapeDescriptor, position: DebugVector, rotation: DebugVector, sensor: boolean): void` — *Unverified: no doc comment*
<a id="member-line"></a>
- `line?(handle: ColliderHandle, a: DebugVector, b: DebugVector): void` — *Unverified: no doc comment*
<a id="member-aabb"></a>
- `aabb?(handle: ColliderHandle, bounds: Aabb): void` — *Unverified: no doc comment*
<a id="member-joint"></a>
- `joint?(handle: JointHandle, a: DebugVector, b: DebugVector): void` — *Unverified: no doc comment*
<a id="member-contact"></a>
- `contact?(manifold: ContactManifold): void` — *Unverified: no doc comment*

## See Also

[`createRecording`](createRecording.md) · [`debugDraw`](debugDraw.md) · [`debugRender`](debugRender.md) · [`DebugVector`](DebugVector.md) · [`RecordedFrame`](RecordedFrame.md) · [`recordFrame`](recordFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Diagnostics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/diagnostics.ts#L260`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/diagnostics.ts#L260)

<!-- END GENERATED -->
