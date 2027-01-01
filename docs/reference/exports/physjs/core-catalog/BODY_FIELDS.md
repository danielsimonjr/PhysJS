[PhysJS Reference](../../index.md) / [Core Catalog](index.md) / BODY_FIELDS

# BODY_FIELDS

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** const · **Entry:** `.` · **Source:** [`core/src/catalog/body-fields.ts:61`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/core/src/catalog/body-fields.ts#L61)

**Usage**

```ts
BODY_FIELDS
```

Every body field, keyed by name.

## Import

```ts
import { BODY_FIELDS } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
const BODY_FIELDS: { readonly position: { readonly components: 3; readonly initial: readonly [0, 0, 0]; readonly rule: 'finite'; readonly planar: 'vector'; readonly role: 'pose'; readonly descriptor: true; }; readonly rotation: { readonly components: 4; readonly initial: readonly [1, 0, 0, 0]; readonly rule: 'finite'; readonly planar: 'angle'; readonly role: 'pose'; readonly descriptor: true; readonly normalize: 'quaternion'; }; readonly linearVelocity: { readonly components: 3; readonly initial: readonly [0, 0, 0]; readonly rule: 'finite'; readonly planar: 'vector'; readonly role: 'velocity'; readonly descriptor: true; }; readonly angularVelocity: { readonly components: 3; readonly initial: readonly [0, 0, 0]; readonly rule: 'finite'; readonly planar: 'axial'; readonly role: 'velocity'; readonly descriptor: true; }; readonly mass: { readonly components: 1; readonly initial: readonly [number]; readonly rule: 'positive'; readonly planar: 'same'; readonly role: 'massProperty'; readonly descriptor: true; readonly scalar: true; }; readonly inertia: { readonly components: 3; readonly initial: readonly [number, number, number]; readonly rule: 'positiveOrInfinite'; readonly planar: 'moment'; readonly role: 'massProperty'; readonly descriptor: true; }; readonly linearDamping: { readonly components: 1; readonly initial: readonly [0]; readonly rule: 'nonNegative'; readonly planar: 'same'; readonly role: 'coefficient'; readonly descriptor: true; readonly scalar: true; }; readonly angularDamping: { readonly components: 1; readonly initial: readonly [0]; readonly rule: 'nonNegative'; readonly planar: 'same'; readonly role: 'coefficient'; readonly descriptor: true; readonly scalar: true; }; readonly gravityScale: { readonly components: 1; readonly initial: readonly [1]; readonly rule: 'finite'; readonly planar: 'same'; readonly role: 'coefficient'; readonly descriptor: true; readonly scalar: true; }; readonly inverseMass: { readonly components: 1; readonly initial: readonly [0]; readonly rule: 'nonNegative'; readonly planar: 'same'; readonly role: 'derived'; readonly descriptor: false; readonly derivedFrom: 'mass'; }; readonly inverseInertia: { readonly components: 3; readonly initial: readonly [0, 0, 0]; readonly rule: 'nonNegative'; readonly planar: 'same'; readonly role: 'derived'; readonly descriptor: false; readonly derivedFrom: 'inertia'; }; readonly force: { readonly components: 3; readonly initial: readonly [0, 0, 0]; readonly rule: 'finite'; readonly planar: 'vector'; readonly role: 'accumulator'; readonly descriptor: false; }; readonly torque: { readonly components: 3; readonly initial: readonly [0, 0, 0]; readonly rule: 'finite'; readonly planar: 'axial'; readonly role: 'accumulator'; readonly descriptor: false; }; readonly sleepTimer: { readonly components: 1; readonly initial: readonly [0]; readonly rule: 'nonNegative'; readonly planar: 'same'; readonly role: 'sleep'; readonly descriptor: false; readonly scalar: true; }; readonly asleep: { readonly components: 1; readonly initial: readonly [0]; readonly rule: 'unitInterval'; readonly planar: 'same'; readonly role: 'sleep'; readonly descriptor: false; readonly scalar: true; }; }
```

## See Also

[`ActiveCollisionTypes`](ActiveCollisionTypes.md) · [`ActiveEvents`](ActiveEvents.md) · [`ActiveHooks`](ActiveHooks.md) · [`BODY_TYPES`](BODY_TYPES.md) · [`BodyTypeName`](BodyTypeName.md) · [`COLLISION_CORES`](COLLISION_CORES.md)

## Reference

- [Public API index](../../../API.md)
- [Core Catalog category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/catalog/body-fields.ts#L61`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/core/src/catalog/body-fields.ts#L61)

<!-- END GENERATED -->
