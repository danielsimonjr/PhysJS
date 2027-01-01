[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / HydraulicAttachment

# HydraulicAttachment

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/hydraulics.ts:135`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/hydraulics.ts#L135)

**Usage**

```ts
interface HydraulicAttachment
```

Bodies and local anchors at the ends of a hydraulic actuator.

## Import

```ts
import type { HydraulicAttachment } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface HydraulicAttachment
```

## Public Members

<a id="member-bodya"></a>
- `readonly bodyA: BodyHandle` — *Unverified: no doc comment*
<a id="member-bodyb"></a>
- `readonly bodyB: BodyHandle` — *Unverified: no doc comment*
<a id="member-anchora"></a>
- `readonly anchorA: NumericInput` — Pivots in each body's local frame, metres.
<a id="member-anchorb"></a>
- `readonly anchorB: NumericInput` — *Unverified: no doc comment*
<a id="member-referencelength"></a>
- `readonly referenceLength: number` — Anchor separation at zero stroke, m.

## See Also

[`applyHydraulicActuator`](applyHydraulicActuator.md) · [`getHydraulicMotion`](getHydraulicMotion.md) · [`HydraulicCircuit`](HydraulicCircuit.md) · [`HydraulicMotion`](HydraulicMotion.md) · [`HydraulicOptions`](HydraulicOptions.md) · [`HydraulicReliefValve`](HydraulicReliefValve.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulics.ts#L135`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/hydraulics.ts#L135)

<!-- END GENERATED -->
