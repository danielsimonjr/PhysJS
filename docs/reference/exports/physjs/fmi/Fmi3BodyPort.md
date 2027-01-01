[PhysJS Reference](../../index.md) / [FMI](index.md) / Fmi3BodyPort

# Fmi3BodyPort

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/fmi/coupling.ts:25`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/fmi/coupling.ts#L25)

**Usage**

```ts
interface Fmi3BodyPort
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { Fmi3BodyPort } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface Fmi3BodyPort
```

## Public Members

<a id="member-body"></a>
- `readonly body: BodyHandle` — *Unverified: no doc comment*
<a id="member-chronoframe"></a>
- `readonly chronoFrame?: FmiMarker & { readonly name: string; readonly moving?: boolean; }` — Send the authored marker's frame and apply any returned force at that point.
<a id="member-position"></a>
- `readonly position?: Fmi3Port` — *Unverified: no doc comment*
<a id="member-rotation"></a>
- `readonly rotation?: Fmi3Port` — *Unverified: no doc comment*
<a id="member-linearvelocity"></a>
- `readonly linearVelocity?: Fmi3Port` — *Unverified: no doc comment*
<a id="member-angularvelocity"></a>
- `readonly angularVelocity?: Fmi3Port` — *Unverified: no doc comment*
<a id="member-force"></a>
- `readonly force?: Fmi3Port` — *Unverified: no doc comment*
<a id="member-torque"></a>
- `readonly torque?: Fmi3Port` — *Unverified: no doc comment*

## See Also

[`Fmi3Axis`](Fmi3Axis.md) · [`Fmi3Coupling`](Fmi3Coupling.md) · [`Fmi3Port`](Fmi3Port.md) · [`stepFmi3World`](stepFmi3World.md) · [`stepFmiWorld`](stepFmiWorld.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/coupling.ts#L25`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/fmi/coupling.ts#L25)

<!-- END GENERATED -->
