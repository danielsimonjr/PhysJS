[PhysJS Reference](../../index.md) / [World](index.md) / addBody

# addBody

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/bodies.ts:120`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/bodies.ts#L120)

**Usage**

```ts
addBody(world, descriptor)
```

Adds a body and returns its handle.

## Import

```ts
import { addBody } from '@danielsimonjr/physjs';
```

## Details

- ```ts const ball = addBody(world, { type: 'dynamic', mass: 1, position: [0, 5, 0] }); ```
- Omitted fields take their `BODY_FIELDS` defaults. Mass and inertia are used only by dynamic bodies; a dynamic body takes them from `addCollider` (by density, through MathTS `massProperties`) or from explicit `mass` and `inertia`. The whole descriptor is checked before anything is stored, so a rejected descriptor leaves the world unchanged.

### TypeScript signatures

```ts
function addBody(world: World, descriptor: BodyDescriptor): BodyHandle
```

## See Also

[`bodyCount`](bodyCount.md) · [`FieldGetter`](FieldGetter.md) · [`FieldSetter`](FieldSetter.md) · [`getAngularVelocity`](getAngularVelocity.md) · [`getBodyType`](getBodyType.md) · [`getLinearVelocity`](getLinearVelocity.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/bodies.ts#L120`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/world/bodies.ts#L120)

<!-- END GENERATED -->
