[PhysJS Reference](../../index.md) / [Hydraulics](index.md) / stepHydraulicNetwork

# stepHydraulicNetwork

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/hydraulics.ts:367`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/hydraulics.ts#L367)

**Usage**

```ts
stepHydraulicNetwork(cylinders, links, dt, rail, machines)
```

Simultaneous backward Euler step on a network of hydraulic cylinders at supplied piston kinematics. Cylinder and link flows use final pressures. linkInflows is positive INTO each chamber, piston first. The optional rail supplies every cylinder. Pass prescribed machine motions as the fifth argument. With no cylinders the rail itself must specify supply and tank. Retain rail.next with each results[i].next.

## Import

```ts
import { stepHydraulicNetwork } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function stepHydraulicNetwork(cylinders: readonly HydraulicCircuit[], links: readonly HydraulicLink[], dt: number, rail?: HydraulicRailDrive, machines?: readonly HydraulicMachineMotion[]): { rail: any; results: { linkInflows: number[]; next: { spool: number; pressures: number[]; }; force: number; cushion: number; flows: number[]; reliefFlows: number[]; reliefPower: number; pressureRates: number[]; spoolRate: number; }[]; links: HydraulicLinkReport[]; }
```

## See Also

[`applyHydraulicActuator`](applyHydraulicActuator.md) · [`getHydraulicMotion`](getHydraulicMotion.md) · [`HydraulicAttachment`](HydraulicAttachment.md) · [`HydraulicCircuit`](HydraulicCircuit.md) · [`HydraulicMotion`](HydraulicMotion.md) · [`HydraulicOptions`](HydraulicOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Hydraulics category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/hydraulics.ts#L367`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/hydraulics.ts#L367)

<!-- END GENERATED -->
