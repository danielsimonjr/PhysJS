[PhysJS Reference](../../index.md) / [Core Catalog](index.md) / BODY_TYPES

# BODY_TYPES

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** const · **Entry:** `.` · **Source:** [`core/src/catalog/body-types.ts:27`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/core/src/catalog/body-types.ts#L27)

**Usage**

```ts
BODY_TYPES
```

Deep-frozen catalog of all four PhysJS body types ('static', 'dynamic', 'kinematic-position', 'kinematic-velocity') and their integration and dynamics flags.

## Import

```ts
import { BODY_TYPES } from '@danielsimonjr/physjs';
```

## Details

- addBody and step read the integrates and dynamic flags directly from this catalog rather than switching on type strings.
- Type names match fourJS BodyType values so the fourJS adapter passes them through unchanged.
- Only 'dynamic' bodies respond to gravity, forces, torques, and damping; the other types have infinite mass properties.

### TypeScript signatures

```ts
const BODY_TYPES: readonly [{ readonly name: "static"; readonly integrates: false; readonly dynamic: false; }, { readonly name: "dynamic"; readonly integrates: true; readonly dynamic: true; }, { readonly name: "kinematic-position"; readonly integrates: false; readonly dynamic: false; }, { ...; }]
```

## Examples

### List Body Type Flags

Inspect which body types integrate velocities and which respond to forces.

**In[1]:=**
```ts
import { BODY_TYPES } from '@danielsimonjr/physjs';

BODY_TYPES.map((b) => ({ name: b.name, integrates: b.integrates, dynamic: b.dynamic }));
```
**Out[1]=**
```text
[{"name":"static","integrates":false,"dynamic":false},{"name":"dynamic","integrates":true,"dynamic":true},{"name":"kinematic-position","integrates":false,"dynamic":false},{"name":"kinematic-velocity","integrates":true,"dynamic":false}]
```

## See Also

`BodyTypeRecord.integrates` · `BodyTypeRecord.dynamic` · [`BodyTypeName`](BodyTypeName.md) · [`addBody`](../world/addBody.md)

## Reference

- [Public API index](../../../API.md)
- [Core Catalog category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`core/src/catalog/body-types.ts#L27`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/core/src/catalog/body-types.ts#L27)

<!-- END GENERATED -->
