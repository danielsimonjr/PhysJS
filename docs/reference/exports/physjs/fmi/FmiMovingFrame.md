[PhysJS Reference](../../index.md) / [FMI](index.md) / FmiMovingFrame

# FmiMovingFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/fmi/frames.ts:21`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/fmi/frames.ts#L21)

**Usage**

```ts
interface FmiMovingFrame
```

Parent-space position, unit quaternion and velocities, always in three dimensions.

## Import

```ts
import type { FmiMovingFrame } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface FmiMovingFrame
```

## Public Members

<a id="member-position"></a>
- `readonly position: readonly number[]` — *Unverified: no doc comment*
<a id="member-rotation"></a>
- `readonly rotation: readonly number[]` — *Unverified: no doc comment*
<a id="member-linearvelocity"></a>
- `readonly linearVelocity: readonly number[]` — *Unverified: no doc comment*
<a id="member-angularvelocity"></a>
- `readonly angularVelocity: readonly number[]` — *Unverified: no doc comment*

## See Also

[`chronoFmiFrameValues`](chronoFmiFrameValues.md) · [`chronoFmiQuaternion`](chronoFmiQuaternion.md) · [`chronoFmiVector`](chronoFmiVector.md) · [`fmiBodyFrame`](fmiBodyFrame.md) · [`FmiMarker`](FmiMarker.md) · [`readChronoFmiFrame`](readChronoFmiFrame.md)

## Reference

- [Public API index](../../../API.md)
- [FMI category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/fmi/frames.ts#L21`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/fmi/frames.ts#L21)

<!-- END GENERATED -->
