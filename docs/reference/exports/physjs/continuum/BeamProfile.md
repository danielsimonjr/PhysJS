[PhysJS Reference](../../index.md) / [Continuum](index.md) / BeamProfile

# BeamProfile

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/tapered-beam.ts:44`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/tapered-beam.ts#L44)

**Usage**

```ts
interface BeamProfile
```

Reference section data and six independent elastic modes.

## Import

```ts
import type { BeamProfile } from '@danielsimonjr/physjs';
```

## TypeScript Signatures

```ts
interface BeamProfile
```

## Public Members

<a id="member-formulation"></a>
- `readonly formulation?: "chrono-10" | "equilibrated"` — Matrix section interpolation. Omitted for conventional sections.
<a id="member-start"></a>
- `readonly start: Station` — *Unverified: no doc comment*
<a id="member-end"></a>
- `readonly end: Station` — *Unverified: no doc comment*
<a id="member-stiffness"></a>
- `readonly stiffness: number[][]` — Maps relative displacement and rotation to the end B wrench.

## See Also

[`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md) · [`AdaptiveStepOptions`](AdaptiveStepOptions.md) · [`AdaptiveStepReport`](AdaptiveStepReport.md) · [`addSoftBody`](addSoftBody.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/tapered-beam.ts#L44`](https://github.com/danielsimonjr/PhysJS/blob/5812f24d2836817d2fd4372e45cb2cc86c560a2e/functions/src/continuum/tapered-beam.ts#L44)

<!-- END GENERATED -->
