[PhysJS Reference](../../index.md) / [Box2D Compatibility](index.md) / boxSceneQueries

# boxSceneQueries

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/box-scene.ts:278`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/box-scene.ts#L278)

**Usage**

```ts
boxSceneQueries(world, bindings)
```

Query live Box bindings. For example, boxSceneQueries(replay.world, replay).

## Import

```ts
import { boxSceneQueries } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function boxSceneQueries(world: World, bindings: BoxQueryBindings): Readonly<{ bodyAt(body: BodyHandle, transform: BoxBodyTransform): Readonly<{ castRay(origin: NumericInput, translation: NumericInput, options?: Pick<BoxBodyCastOptions, "maxFraction" | "filter">): BoxBodyHit | undefined; castShape(shape: BoxQueryShape, origin: NumericInput, translation: NumericInput, options?: BoxBodyCastOptions): BoxBodyHit | undefined; overlapShape(shape: BoxQueryShape, origin: NumericInput, options?: BoxBodyOptions): boolean; collideMover(shape: BoxQueryShape, origin: NumericInput, options?: BoxBodyMoverOptions): BoxBodyPlane[]; }>; raycast(origin: NumericInput, direction: NumericInput, maxDistance?: number, options?: BoxRayOptions): BoxRayHit | undefined; raycastAll(origin: NumericInput, direction: NumericInput, maxDistance?: number, options?: BoxRayOptions): BoxRayHit[]; shapeCast(shape: ShapeDescriptor, origin: NumericInput, displacement: NumericInput, options?: BoxCastOptions): BoxShapeHit | undefined; shapeCastAll: (shape: ShapeDescriptor, origin: NumericInput, displacement: NumericInput, options?: BoxCastOptions) => BoxShapeHit[]; overlap(shape: ShapeDescriptor, position: NumericInput, rotation?: NumericInput, options?: BoxSceneOptions): BoxOverlapHit[]; pointQuery(point: NumericInput, options?: BoxSceneOptions): BoxOverlapHit[]; queryAabb(min: NumericInput, max: NumericInput, options?: BoxSceneOptions): BoxOverlapHit[]; }>
```

## See Also

[`BoxCastOptions`](BoxCastOptions.md) · [`BoxHitIdentity`](BoxHitIdentity.md) · [`BoxOverlapHit`](BoxOverlapHit.md) · [`BoxQueryBindings`](BoxQueryBindings.md) · [`BoxQueryIndex`](BoxQueryIndex.md) · [`BoxRayHit`](BoxRayHit.md)

## Reference

- [Public API index](../../../API.md)
- [Box2D Compatibility category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/box-scene.ts#L278`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/box-scene.ts#L278)

<!-- END GENERATED -->
