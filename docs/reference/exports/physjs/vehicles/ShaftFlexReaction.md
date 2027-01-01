[PhysJS Reference](../../index.md) / [Vehicles](index.md) / ShaftFlexReaction

# ShaftFlexReaction

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/vehicle-torsion.ts:38`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/vehicle-torsion.ts#L38)

**Usage**

```ts
interface ShaftFlexReaction
```

> **Unverified:** no doc comment in source.

## Import

```ts
import type { ShaftFlexReaction } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface ShaftFlexReaction
```

## Public Members

<a id="member-drivingspeed"></a>
- `readonly drivingSpeed: number` — End angular speeds in rad/s immediately upstream and downstream of the spring.
<a id="member-drivenspeed"></a>
- `readonly drivenSpeed: number` — *Unverified: no doc comment*
<a id="member-torque"></a>
- `readonly torque: number` — Mean applied torque on the driven rotor, N m.
<a id="member-endtorque"></a>
- `readonly endTorque: number` — Constitutive torque at the end of the step. Equals torque for implicit integration.
<a id="member-energy"></a>
- `readonly energy: number` — Recoverable spring energy at the end of the step, J.
<a id="member-dampingloss"></a>
- `readonly dampingLoss: number` — Physical damping loss in J using the rate sampled by the selected scheme.
<a id="member-integrationloss"></a>
- `readonly integrationLoss: number` — Signed integration loss in J, excluding rotor integration losses. Negative means energy injection.

## See Also

[`ShaftFlexOptions`](ShaftFlexOptions.md) · [`ShaftFlexState`](ShaftFlexState.md) · [`ShaftFlexTelemetry`](ShaftFlexTelemetry.md) · [`ShaftTwist`](ShaftTwist.md)

## Reference

- [Public API index](../../../API.md)
- [Vehicles category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/vehicle-torsion.ts#L38`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/vehicle-torsion.ts#L38)

<!-- END GENERATED -->
