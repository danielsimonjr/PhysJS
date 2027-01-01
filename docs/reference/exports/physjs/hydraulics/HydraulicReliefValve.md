[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / HydraulicReliefValve

# HydraulicReliefValve

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/hydraulics.ts:53`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/hydraulics.ts#L53)

**Usage**

```ts
interface HydraulicReliefValve
```

One-way spring relief to the tank, linear above the cracking threshold.

## Import

```ts
import type { HydraulicReliefValve } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface HydraulicReliefValve
```

## Public Members

<a id="member-crackingpressure"></a>
- `readonly crackingPressure: number` — Differential pressure above the tank at which venting begins, Pa.
<a id="member-conductance"></a>
- `readonly conductance: number` — Slope of discharge versus pressure above the threshold, m³/(s Pa).

## See Also

[`applyHydraulicActuator`](applyHydraulicActuator.md) · [`getHydraulicMotion`](getHydraulicMotion.md) · [`HydraulicAttachment`](HydraulicAttachment.md) · [`HydraulicCircuit`](HydraulicCircuit.md) · [`HydraulicMotion`](HydraulicMotion.md) · [`HydraulicOptions`](HydraulicOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulics.ts#L53`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/hydraulics.ts#L53)

<!-- END GENERATED -->
