[PhysJS Reference](../../index.md) / [Continuum](index.md) / ShellLayerResponse

# ShellLayerResponse

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/laminate.ts:42`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/laminate.ts#L42)

**Usage**

```ts
interface ShellLayerResponse
```

Computed response at a shell layer.

## Import

```ts
import type { ShellLayerResponse } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShellLayerResponse
```

## Public Members

<a id="member-angle"></a>
- `angle: number` — *Unverified: no doc comment*
<a id="member-bottom"></a>
- `bottom: ShellLayerFace` — *Unverified: no doc comment*
<a id="member-top"></a>
- `top: ShellLayerFace` — *Unverified: no doc comment*
<a id="member-transversestrain"></a>
- `transverseStrain: number[]` — Engineering shear in material axes 13, 23.
<a id="member-transversestress"></a>
- `transverseStress: number[]` — Effective transverse shear in Pa, including the 5/6 correction.

## See Also

[`LayeredShellElement`](LayeredShellElement.md) · [`ShellLayer`](ShellLayer.md) · [`ShellLayerFace`](ShellLayerFace.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/laminate.ts#L42`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/continuum/laminate.ts#L42)

<!-- END GENERATED -->
