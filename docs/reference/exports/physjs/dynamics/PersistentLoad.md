[PhysJS Reference](../../index.md) / [Dynamics](index.md) / PersistentLoad

# PersistentLoad

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/dynamics/persistent-loads.ts:16`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/dynamics/persistent-loads.ts#L16)

**Usage**

```ts
interface PersistentLoad
```

A world-space force in N and/or torque in N m held across simulation steps.

## Import

```ts
import type { PersistentLoad } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface PersistentLoad
```

## Public Members

<a id="member-force"></a>
- `readonly force?: NumericInput` — *Unverified: no doc comment*
<a id="member-torque"></a>
- `readonly torque?: NumericInput` — *Unverified: no doc comment*
<a id="member-point"></a>
- `readonly point?: NumericInput` — Evaluate the moment of the force about the current centre of mass once, when assigned.

## See Also

[`addPersistentLoad`](addPersistentLoad.md) · [`clearPersistentLoad`](clearPersistentLoad.md) · [`getPersistentLoad`](getPersistentLoad.md) · [`setPersistentLoad`](setPersistentLoad.md)

## Reference

- [Public API index](../../../API.md)
- [Dynamics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/dynamics/persistent-loads.ts#L16`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/dynamics/persistent-loads.ts#L16)

<!-- END GENERATED -->
