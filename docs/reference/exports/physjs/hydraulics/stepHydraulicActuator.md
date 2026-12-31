[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / stepHydraulicActuator

# stepHydraulicActuator

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/hydraulics.ts:303`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/hydraulics.ts#L303)

**Usage**

```ts
stepHydraulicActuator(options, state, motion, dt)
```

Backward Euler port flows at the given piston kinematics. Returns a fresh state. The caller can commit it with its mechanical step.

## Import

```ts
import { stepHydraulicActuator } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepHydraulicActuator(options: HydraulicOptions, state: HydraulicState, motion: HydraulicMotion, dt: number): { next: { spool: number; pressures: number[]; }; force: number; cushion: number; flows: number[]; reliefFlows: number[]; reliefPower: number; pressureRates: number[]; spoolRate: number; }
```

## See Also

[`applyHydraulicActuator`](applyHydraulicActuator.md) · [`getHydraulicMotion`](getHydraulicMotion.md) · [`HydraulicAttachment`](HydraulicAttachment.md) · [`HydraulicCircuit`](HydraulicCircuit.md) · [`HydraulicMotion`](HydraulicMotion.md) · [`HydraulicOptions`](HydraulicOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulics.ts#L303`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/hydraulics.ts#L303)

<!-- END GENERATED -->
