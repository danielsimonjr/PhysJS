[PhysJS Reference](../../index.md) / [Tires](index.md) / TMsimpleCurve

# TMsimpleCurve

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/tmeasy.ts:25`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/tmeasy.ts#L25)

**Usage**

```ts
interface TMsimpleCurve
```

Each pair is measured at nominal load and twice nominal load, respectively.

## Import

```ts
import type { TMsimpleCurve } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TMsimpleCurve
```

## Public Members

<a id="member-stiffness"></a>
- `readonly stiffness: Pair` — N per unit of normalized slip.
<a id="member-peakforce"></a>
- `readonly peakForce: Pair` — *Unverified: no doc comment*
<a id="member-slidingforce"></a>
- `readonly slidingForce: Pair` — *Unverified: no doc comment*

## See Also

[`pac02NormalForce`](pac02NormalForce.md) · [`pac89NormalForce`](pac89NormalForce.md) · [`TMeasyCurve`](TMeasyCurve.md) · [`TMeasyModel`](TMeasyModel.md) · [`tmeasyNormalForce`](tmeasyNormalForce.md) · [`TMsimpleModel`](TMsimpleModel.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tmeasy.ts#L25`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/tmeasy.ts#L25)

<!-- END GENERATED -->
