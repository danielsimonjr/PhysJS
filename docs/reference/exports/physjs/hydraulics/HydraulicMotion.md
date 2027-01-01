[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / HydraulicMotion

# HydraulicMotion

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/hydraulics.ts:127`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/hydraulics.ts#L127)

**Usage**

```ts
interface HydraulicMotion
```

Actuator extension, extension rate and valve command.

## Import

```ts
import type { HydraulicMotion } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface HydraulicMotion
```

## Public Members

<a id="member-stroke"></a>
- `readonly stroke: number` — Extension from the initial chamber lengths (m), extension rate (m/s) and valve command.
<a id="member-speed"></a>
- `readonly speed: number` — *Unverified: no doc comment*
<a id="member-command"></a>
- `readonly command: number` — *Unverified: no doc comment*

## See Also

[`applyHydraulicActuator`](applyHydraulicActuator.md) · [`getHydraulicMotion`](getHydraulicMotion.md) · [`HydraulicAttachment`](HydraulicAttachment.md) · [`HydraulicCircuit`](HydraulicCircuit.md) · [`HydraulicOptions`](HydraulicOptions.md) · [`HydraulicReliefValve`](HydraulicReliefValve.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulics.ts#L127`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/hydraulics.ts#L127)

<!-- END GENERATED -->
