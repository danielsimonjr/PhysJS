[PhysJS Reference](../../index.md) / [Core Catalog](index.md) / JointEventName

# JointEventName

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`core/src/catalog/events.ts:51`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/core/src/catalog/events.ts#L51)

**Usage**

```ts
type JointEventName
```

Names of the events about one joint.

## Import

```ts
import type { JointEventName } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type JointEventName = Extract<(typeof EVENT_TYPES)[number], { subject: 'joint' }>['name'];
```

## See Also

[`EVENT_TYPES`](EVENT_TYPES.md) · [`ActiveCollisionTypes`](ActiveCollisionTypes.md) · [`ActiveEvents`](ActiveEvents.md) · [`ActiveHooks`](ActiveHooks.md) · [`BODY_FIELDS`](BODY_FIELDS.md) · [`BODY_TYPES`](BODY_TYPES.md)

## Reference

- [Public API index](../../../API.md)
- [Core Catalog category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/catalog/events.ts#L51`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/core/src/catalog/events.ts#L51)

<!-- END GENERATED -->
