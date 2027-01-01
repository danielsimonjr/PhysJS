[PhysJS Reference](../../index.md) / [Core Catalog](index.md) / EVENT_TYPES

# EVENT_TYPES

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** const · **Entry:** `.` · **Source:** [`core/src/catalog/events.ts:20`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/core/src/catalog/events.ts#L20)

**Usage**

```ts
EVENT_TYPES
```

Every event type, in the order `step` queues them.

## Import

```ts
import { EVENT_TYPES } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
const EVENT_TYPES: readonly [{ readonly name: 'contactBegin'; readonly subject: 'pair'; readonly description: 'two colliders started touching'; }, { readonly name: 'contactEnd'; readonly subject: 'pair'; readonly description: 'two colliders stopped touching'; }, { readonly name: 'sensorBegin'; readonly subject: 'pair'; readonly description: 'a sensor overlap started'; }, { readonly name: 'sensorEnd'; readonly subject: 'pair'; readonly description: 'a sensor overlap ended'; }, { readonly name: 'hit'; readonly subject: 'pair'; readonly description: 'an impulse stopped an approach above the selected speed'; }, { readonly name: 'contactForce'; readonly subject: 'pair'; readonly description: 'the sum of normal forces exceeded the selected threshold'; }, { readonly name: 'jointThreshold'; readonly subject: 'joint'; readonly description: 'a joint reaction met or exceeded its force or torque threshold'; }, { readonly name: 'wake'; readonly subject: 'body'; readonly description: 'a sleeping body woke up'; }, { readonly name: 'sleep'; readonly subject: 'body'; readonly description: 'a body came to rest and fell asleep'; }]
```

## See Also

[`JointEventName`](JointEventName.md) · [`ActiveCollisionTypes`](ActiveCollisionTypes.md) · [`ActiveEvents`](ActiveEvents.md) · [`ActiveHooks`](ActiveHooks.md) · [`BODY_FIELDS`](BODY_FIELDS.md) · [`BODY_TYPES`](BODY_TYPES.md)

## Reference

- [Public API index](../../../API.md)
- [Core Catalog category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/catalog/events.ts#L20`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/core/src/catalog/events.ts#L20)

<!-- END GENERATED -->
