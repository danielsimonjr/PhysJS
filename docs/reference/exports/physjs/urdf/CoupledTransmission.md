[PhysJS Reference](../../index.md) / [URDF](index.md) / CoupledTransmission

# CoupledTransmission

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/urdf-coupled.ts:15`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/urdf-coupled.ts#L15)

**Usage**

```ts
interface CoupledTransmission
```

Signed actuator and joint reductions in role order. Offsets use joint units.

## Import

```ts
import type { CoupledTransmission } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface CoupledTransmission
```

## Public Members

<a id="member-type"></a>
- `readonly type: "differential" | "fourBar"` — *Unverified: no doc comment*
<a id="member-actuatorreduction"></a>
- `readonly actuatorReduction: Pair<number>` — *Unverified: no doc comment*
<a id="member-jointreduction"></a>
- `readonly jointReduction: Pair<number>` — *Unverified: no doc comment*
<a id="member-offsets"></a>
- `readonly offsets: Pair<number>` — *Unverified: no doc comment*
<a id="member-ignoretransmissionabsoluteencoder"></a>
- `readonly ignoreTransmissionAbsoluteEncoder?: boolean` — *Unverified: no doc comment*

## See Also

[`commandUrdfTransmission`](commandUrdfTransmission.md) · [`coupledTransmissionSensors`](coupledTransmissionSensors.md) · [`coupledTransmissionToActuators`](coupledTransmissionToActuators.md) · [`coupledTransmissionToJoints`](coupledTransmissionToJoints.md) · [`getUrdfTransmissionState`](getUrdfTransmissionState.md) · [`TransmissionEffortConvention`](TransmissionEffortConvention.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-coupled.ts#L15`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/urdf-coupled.ts#L15)

<!-- END GENERATED -->
