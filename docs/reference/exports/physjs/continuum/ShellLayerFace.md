[PhysJS Reference](../../index.md) / [Continuum](index.md) / ShellLayerFace

# ShellLayerFace

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/laminate.ts:32`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/laminate.ts#L32)

**Usage**

```ts
interface ShellLayerFace
```

Face of a layer in a shell section.

## Import

```ts
import type { ShellLayerFace } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShellLayerFace
```

## Public Members

<a id="member-z"></a>
- `z: number` — Signed distance from the geometric midsurface in m.
<a id="member-strain"></a>
- `strain: number[]` — Material components 11, 22, 12 with engineering shear.
<a id="member-stress"></a>
- `stress: number[]` — Plane-stress components 11, 22, 12 in Pa.

## See Also

[`LayeredShellElement`](LayeredShellElement.md) · [`ShellLayer`](ShellLayer.md) · [`ShellLayerResponse`](ShellLayerResponse.md) · [`AdaptiveMethod`](AdaptiveMethod.md) · [`AdaptiveModel`](AdaptiveModel.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/laminate.ts#L32`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/continuum/laminate.ts#L32)

<!-- END GENERATED -->
