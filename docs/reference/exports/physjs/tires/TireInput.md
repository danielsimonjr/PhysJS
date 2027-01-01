[PhysJS Reference](../../index.md) / [Tires](index.md) / TireInput

# TireInput

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/tires.ts:52`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/tires.ts#L52)

**Usage**

```ts
interface TireInput
```

Operating conditions for a tire evaluation.

## Import

```ts
import type { TireInput } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TireInput
```

## Public Members

<a id="member-normalload"></a>
- `readonly normalLoad: number` — Positive normal force in N and coefficient of friction.
<a id="member-friction"></a>
- `readonly friction: number` — *Unverified: no doc comment*
<a id="member-radius"></a>
- `readonly radius: number` — *Unverified: no doc comment*
<a id="member-longitudinalspeed"></a>
- `readonly longitudinalSpeed: number` — Forward and rightward speeds relative to the road, m/s.
<a id="member-lateralspeed"></a>
- `readonly lateralSpeed: number` — *Unverified: no doc comment*
<a id="member-angularspeed"></a>
- `readonly angularSpeed: number` — Positive when rolling forward, rad/s.
<a id="member-camber"></a>
- `readonly camber?: number` — TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala axle tilt relative to the contact plane (rad). Requires tread width.
<a id="member-deflection"></a>
- `readonly deflection?: number` — TMeasy, TMsimple, PAC89, PAC02 or Chrono Fiala geometric compression in metres. Otherwise inferred from load.
<a id="member-time"></a>
- `readonly time?: number` — Absolute time for the optional tread startup ramp, seconds. Defaults to zero.
<a id="member-side"></a>
- `readonly side?: "left" | "right"` — PAC02 mounted side. Defaults to the measured side on prescribed wheels.

## See Also

[`evaluateTire`](evaluateTire.md) · [`stepPac02Tire`](stepPac02Tire.md) · [`stepPac89Tire`](stepPac89Tire.md) · [`stepTMeasyTire`](stepTMeasyTire.md) · [`stepTMsimpleTire`](stepTMsimpleTire.md) · [`TireForces`](TireForces.md)

## Reference

- [Public API index](../../../API.md)
- [Tires category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/tires.ts#L52`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/tires.ts#L52)

<!-- END GENERATED -->
