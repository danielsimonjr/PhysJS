[PhysJS Reference](../../index.md) / [Tires](index.md) / ShellTireOptions

# ShellTireOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/shell-tire.ts:37`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/shell-tire.ts#L37)

**Usage**

```ts
interface ShellTireOptions
```

Isotropic toroidal shell in the rim frame. Local +X is the axle.

## Import

```ts
import type { ShellTireOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShellTireOptions
```

## Public Members

<a id="member-rimradius"></a>
- `readonly rimRadius: number` — Radius of both beads in m.
<a id="member-height"></a>
- `readonly height: number` — Section radius in m. Width is twice this value.
<a id="member-segments"></a>
- `readonly segments: number` — Circumferential panels and panels from bead to bead.
<a id="member-widthsegments"></a>
- `readonly widthSegments: number` — *Unverified: no doc comment*
<a id="member-thickness"></a>
- `readonly thickness: number` — Shell thickness (m), Young's modulus (Pa), Poisson ratio and density (kg/m³).
<a id="member-young"></a>
- `readonly young: number` — *Unverified: no doc comment*
<a id="member-poisson"></a>
- `readonly poisson: number` — *Unverified: no doc comment*
<a id="member-density"></a>
- `readonly density: number` — *Unverified: no doc comment*
<a id="member-pressure"></a>
- `readonly pressure?: number` — Constant gauge pressure in Pa. Default zero.
<a id="member-pressuredistribution"></a>
- `readonly pressureDistribution?: "consistent" | "equal"` — Share panel pressure equally between corners or use consistent shape weights (default).
<a id="member-contact"></a>
- `readonly contact?: { readonly distribution?: "node" | "area"; readonly widthSamples?: number; readonly samples?: number; readonly radius?: number; readonly stiffness: number; readonly damping: number; readonly friction: number; readonly slipSpeed: number; }` — Optional discrete pads or area-integrated tread.

## See Also

[`applyShellTire`](applyShellTire.md) · [`createShellTire`](createShellTire.md) · [`getShellTireState`](getShellTireState.md) · [`setShellTireState`](setShellTireState.md) · [`ShellSpindle`](ShellSpindle.md) · [`ShellSpindleOptions`](ShellSpindleOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/shell-tire.ts#L37`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/shell-tire.ts#L37)

<!-- END GENERATED -->
