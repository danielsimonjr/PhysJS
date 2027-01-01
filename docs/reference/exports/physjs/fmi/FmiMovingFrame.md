[PhysJS Reference](../../index.md) / [FMI](index.md) / FmiMovingFrame

# FmiMovingFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/fmi/frames.ts:21`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/fmi/frames.ts#L21)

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
- Source [`functions/src/fmi/frames.ts#L21`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/fmi/frames.ts#L21)

<!-- END GENERATED -->
