[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / createBoxQueryIndex

# createBoxQueryIndex

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/box-scene.ts:285`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/box-scene.ts#L285)

**Usage**

```ts
createBoxQueryIndex(world, bindings)
```

Capture the world and its native identity maps together. Pass new bindings to refresh after seeking a replay to another retained frame.

## Import

```ts
import { createBoxQueryIndex } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function createBoxQueryIndex(world: World, bindings: BoxQueryBindings): Readonly<{ revision: number; steps: number; time: number; size: number; refresh(next?: BoxQueryBindings): void; bodyAt(body: BodyHandle, transform: BoxBodyTransform): Readonly<{ castRay(origin: NumericInput, translation: NumericInput, options?: Pick<BoxBodyCastOptions, "maxFraction" | "filter">): BoxBodyHit | undefined; castShape(shape: BoxQueryShape, origin: NumericInput, translation: NumericInput, options?: BoxBodyCastOptions): BoxBodyHit | undefined; overlapShape(shape: BoxQueryShape, origin: NumericInput, options?: BoxBodyOptions): boolean; collideMover(shape: BoxQueryShape, origin: NumericInput, options?: BoxBodyMoverOptions): BoxBodyPlane[]; }>; raycast(origin: NumericInput, direction: NumericInput, maxDistance?: number, options?: BoxRayOptions): BoxRayHit | undefined; raycastAll(origin: NumericInput, direction: NumericInput, maxDistance?: number, options?: BoxRayOptions): BoxRayHit[]; shapeCast(shape: ShapeDescriptor, origin: NumericInput, displacement: NumericInput, options?: BoxCastOptions): BoxShapeHit | undefined; shapeCastAll: (shape: ShapeDescriptor, origin: NumericInput, displacement: NumericInput, options?: BoxCastOptions) => BoxShapeHit[]; overlap(shape: ShapeDescriptor, position: NumericInput, rotation?: NumericInput, options?: BoxSceneOptions): BoxOverlapHit[]; pointQuery(point: NumericInput, options?: BoxSceneOptions): BoxOverlapHit[]; queryAabb(min: NumericInput, max: NumericInput, options?: BoxSceneOptions): BoxOverlapHit[]; }>
```

## See Also

[`BoxCastOptions`](BoxCastOptions.md) · [`BoxHitIdentity`](BoxHitIdentity.md) · [`BoxOverlapHit`](BoxOverlapHit.md) · [`BoxQueryBindings`](BoxQueryBindings.md) · [`BoxQueryIndex`](BoxQueryIndex.md) · [`BoxRayHit`](BoxRayHit.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-scene.ts#L285`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/box-scene.ts#L285)

<!-- END GENERATED -->
