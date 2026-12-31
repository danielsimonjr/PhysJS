[PhysJS Reference](../../index.md) / [Continuum](index.md) / fpmShapeFunctions

# fpmShapeFunctions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/frame.ts:322`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/frame.ts#L322)

**Usage**

```ts
fpmShapeFunctions(frame, element, t)
```

Local 6x12 section displacement and strain operators at t in [0,1], and interpolated 6x6 constitutive matrices. FPM members only. Apply shape transpose to a local wrench for a work-equivalent point load.

## Import

```ts
import { fpmShapeFunctions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function fpmShapeFunctions(frame: Frame, element: number, t: number): { shape: number[][]; strain: number[][]; rigidityMatrix: number[][]; massMatrix: number[][]; }
```

## See Also

[`BeamElement`](BeamElement.md) · [`BeamSectionProperties`](BeamSectionProperties.md) · [`createFrame`](createFrame.md) · [`Frame`](Frame.md) · [`FrameBeamElement`](FrameBeamElement.md) · [`frameEnergy`](frameEnergy.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/frame.ts#L322`](https://github.com/danielsimonjr/PhysJS/blob/6777a9947d5e43c0ac5a3472b6969d5ecdbd027a/functions/src/continuum/frame.ts#L322)

<!-- END GENERATED -->
