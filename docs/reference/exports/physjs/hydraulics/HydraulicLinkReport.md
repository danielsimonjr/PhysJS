[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / HydraulicLinkReport

# HydraulicLinkReport

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/hydraulic-links.ts:27`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/hydraulic-links.ts#L27)

**Usage**

```ts
interface HydraulicLinkReport
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { HydraulicLinkReport } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface HydraulicLinkReport
```

## Public Members

<a id="member-pressuredrop"></a>
- `pressureDrop: number` — End pressure at A minus that at B, Pa.
<a id="member-flow"></a>
- `flow: number` — Signed volume rate from A toward B, m³/s.
<a id="member-power"></a>
- `power: number` — Hydraulic power dissipated in the restriction, W.

## See Also

[`HydraulicLink`](HydraulicLink.md) · [`applyHydraulicActuator`](applyHydraulicActuator.md) · [`getHydraulicMotion`](getHydraulicMotion.md) · [`HydraulicAttachment`](HydraulicAttachment.md) · [`HydraulicCircuit`](HydraulicCircuit.md) · [`HydraulicDrive`](HydraulicDrive.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulic-links.ts#L27`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/hydraulic-links.ts#L27)

<!-- END GENERATED -->
