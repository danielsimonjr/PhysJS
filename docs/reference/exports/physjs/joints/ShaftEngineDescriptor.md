[PhysJS Reference](../../index.md) / [Joints](index.md) / ShaftEngineDescriptor

# ShaftEngineDescriptor

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/joints/shaft-engine.ts:15`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/joints/shaft-engine.ts#L15)

**Usage**

```ts
interface ShaftEngineDescriptor
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { ShaftEngineDescriptor } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShaftEngineDescriptor<Port = string>
```

## Public Members

<a id="member-id"></a>
- `readonly id: string` — *Unverified: no doc comment*
<a id="member-ports"></a>
- `readonly ports: readonly (Port | { readonly fixed: true; })[]` — Crank and block, in that order. Only the latter can be fixed.
<a id="member-torquecurve"></a>
- `readonly torqueCurve: readonly NumericInput[]` — Full-throttle [relative rad/s, nonnegative N m], increasing from zero speed.
<a id="member-losscurve"></a>
- `readonly lossCurve?: readonly NumericInput[]` — Parasitic [relative rad/s, nonpositive N m], starting at [0,0].
<a id="member-governor"></a>
- `readonly governor?: { readonly starterTorque: number; readonly starterSpeed: number; readonly fireSpeed: number; readonly stallSpeed: number; readonly idleSpeed: number; readonly idleGain: number; readonly responseTime: number; readonly cutoffSpeed?: number; }` — Optional starter, firing latch, idle regulator and manifold response.
<a id="member-throttle"></a>
- `readonly throttle?: number` — *Unverified: no doc comment*
<a id="member-ignition"></a>
- `readonly ignition?: boolean` — *Unverified: no doc comment*
<a id="member-starter"></a>
- `readonly starter?: boolean` — *Unverified: no doc comment*

## See Also

[`addShaftEngine`](addShaftEngine.md) · [`getShaftEngineState`](getShaftEngineState.md) · [`removeShaftEngine`](removeShaftEngine.md) · [`setShaftEngine`](setShaftEngine.md) · [`ShaftEngineCommand`](ShaftEngineCommand.md) · [`ShaftEngineGovernor`](ShaftEngineGovernor.md)

## Reference

- [Public API index](../../../API.md)
- [Joints category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/joints/shaft-engine.ts#L15`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/joints/shaft-engine.ts#L15)

<!-- END GENERATED -->
