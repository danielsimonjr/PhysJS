[PhysJS Reference](../../index.md) / [Continuum](index.md) / HexaCurvature

# HexaCurvature

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/structure.ts:93`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/structure.ts#L93)

**Usage**

```ts
interface HexaCurvature
```

Optional constraints and generalized loads on a brick's three local second derivatives, in rr, ss, tt order with world xyz components.

## Import

```ts
import type { HexaCurvature } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface HexaCurvature
```

## Public Members

<a id="member-fixed"></a>
- `readonly fixed?: readonly boolean[]` — Constrain selected curvature components to zero. Defaults to nine free axes.
<a id="member-load"></a>
- `readonly load?: readonly number[]` — Nine generalized loads in N m², conjugate to the curvatures in 1/m.

## See Also

[`createSparseStructure`](createSparseStructure.md) · [`createStructure`](createStructure.md) · [`elementStress`](elementStress.md) · [`ElementStress`](ElementStress-type-2.md) · [`HexaElement`](HexaElement.md) · [`hexaStressAt`](hexaStressAt.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/structure.ts#L93`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/continuum/structure.ts#L93)

<!-- END GENERATED -->
