[PhysJS Reference](../../index.md) / [URDF](index.md) / UrdfCoupledTransmission

# UrdfCoupledTransmission

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/urdf-coupled.ts:24`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/urdf-coupled.ts#L24)

**Usage**

```ts
interface UrdfCoupledTransmission
```

Two actuators and joints sorted by their XML roles.

## Import

```ts
import type { UrdfCoupledTransmission } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface UrdfCoupledTransmission
```

## Public Members

<a id="member-name"></a>
- `readonly name: string` — *Unverified: no doc comment*
<a id="member-joints"></a>
- `readonly joints: Pair<string>` — *Unverified: no doc comment*
<a id="member-actuators"></a>
- `readonly actuators: Pair<string>` — *Unverified: no doc comment*
<a id="member-jointinterfaces"></a>
- `readonly jointInterfaces: Pair<readonly string[]>` — *Unverified: no doc comment*
<a id="member-actuatorinterfaces"></a>
- `readonly actuatorInterfaces: Pair<readonly string[]>` — *Unverified: no doc comment*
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

[`commandUrdfTransmission`](commandUrdfTransmission.md) · [`CoupledTransmission`](CoupledTransmission.md) · [`coupledTransmissionSensors`](coupledTransmissionSensors.md) · [`coupledTransmissionToActuators`](coupledTransmissionToActuators.md) · [`coupledTransmissionToJoints`](coupledTransmissionToJoints.md) · [`getUrdfTransmissionState`](getUrdfTransmissionState.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-coupled.ts#L24`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/urdf-coupled.ts#L24)

<!-- END GENERATED -->
