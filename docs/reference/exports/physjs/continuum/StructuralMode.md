[PhysJS Reference](../../index.md) / [Continuum](index.md) / StructuralMode

# StructuralMode

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/structure.ts:728`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/structure.ts#L728)

**Usage**

```ts
interface StructuralMode
```

Vibration mode of a constrained structure.

## Import

```ts
import type { StructuralMode } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface StructuralMode
```

## Public Members

<a id="member-frequency"></a>
- `frequency: number` — Natural frequency in Hz.
<a id="member-shape"></a>
- `shape: Float64Array<ArrayBufferLike>` — Mass-normalized displacement mode, including zeros at fixed axes.

## See Also

[`createSparseStructure`](createSparseStructure.md) · [`createStructure`](createStructure.md) · [`elementStress`](elementStress.md) · [`ElementStress`](ElementStress-type-2.md) · [`HexaCurvature`](HexaCurvature-interface-2.md) · [`HexaElement`](HexaElement.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/structure.ts#L728`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/continuum/structure.ts#L728)

<!-- END GENERATED -->
