[PhysJS Reference](../../index.md) / [Instruments & Sensors](index.md) / ScanFrame

# ScanFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/instruments.ts:157`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/instruments.ts#L157)

**Usage**

```ts
interface ScanFrame
```

Measurements collected in one sensor scan.

## Import

```ts
import type { ScanFrame } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ScanFrame<T>
```

## Public Members

<a id="member-time"></a>
- `readonly time: number` — *Unverified: no doc comment*
<a id="member-width"></a>
- `readonly width: number` — *Unverified: no doc comment*
<a id="member-height"></a>
- `readonly height: number` — *Unverified: no doc comment*
<a id="member-returns"></a>
- `readonly returns: (T | undefined)[]` — Row-major, one entry per beam. Missing or out-of-range returns are undefined.

## See Also

[`captureDepth`](captureDepth.md) · [`createImu`](createImu.md) · [`DepthFrame`](DepthFrame.md) · [`DepthOptions`](DepthOptions.md) · [`Imu`](Imu.md) · [`ImuSample`](ImuSample.md)

## Reference

- [Public API index](../../../API.md)
- [Instruments & Sensors category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/instruments.ts#L157`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/instruments.ts#L157)

<!-- END GENERATED -->
