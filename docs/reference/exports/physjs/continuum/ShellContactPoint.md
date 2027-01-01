[PhysJS Reference](../../index.md) / [Continuum](index.md) / ShellContactPoint

# ShellContactPoint

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/shell-contact.ts:46`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/shell-contact.ts#L46)

**Usage**

```ts
interface ShellContactPoint
```

A load-bearing sample in the two-pass shell contact integral.

## Import

```ts
import type { ShellContactPoint } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShellContactPoint
```

## Public Members

<a id="member-source"></a>
- `source: number` — *Unverified: no doc comment*
<a id="member-target"></a>
- `target: number` — *Unverified: no doc comment*
<a id="member-station"></a>
- `station: number` — Zero-based station, in cell then corner order.
<a id="member-sourceweights"></a>
- `sourceWeights: number[]` — Nodal weights in source and target corner order, respectively.
<a id="member-targetweights"></a>
- `targetWeights: number[]` — *Unverified: no doc comment*
<a id="member-coordinates"></a>
- `coordinates: number[]` — Natural coordinates on the target, between −1 and 1.
<a id="member-feature"></a>
- `feature: "edge" | "face" | "corner"` — *Unverified: no doc comment*
<a id="member-gap"></a>
- `gap: number` — Signed separation in m. Negative in compression.
<a id="member-normal"></a>
- `normal: number[]` — Unit vector from the target to the source midsurface.
<a id="member-pressure"></a>
- `pressure: number` — Pressure in Pa and half the reference quadrature area in m².
<a id="member-area"></a>
- `area: number` — *Unverified: no doc comment*
<a id="member-force"></a>
- `force: number[]` — Physical force in N on the source. The opposite force acts on the target.
<a id="member-shear"></a>
- `shear?: ShellContactShear` — Friction force and two couples. Absent on the increment completing cohesive rupture.
<a id="member-sourcepoint"></a>
- `sourcePoint: number[]` — World positions on the source and target midsurfaces, in m.
<a id="member-targetpoint"></a>
- `targetPoint: number[]` — *Unverified: no doc comment*

## See Also

[`ShellContactResponse`](ShellContactResponse.md) · [`ShellSelfContact`](ShellSelfContact.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/shell-contact.ts#L46`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/shell-contact.ts#L46)

<!-- END GENERATED -->
