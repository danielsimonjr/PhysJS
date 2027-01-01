[PhysJS Reference](../../index.md) / [URDF](index.md) / UrdfTransmission

# UrdfTransmission

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/urdf-transmission.ts:9`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/urdf-transmission.ts#L9)

**Usage**

```ts
interface UrdfTransmission
```

Named mapping between an actuator and a robot joint.

## Import

```ts
import type { UrdfTransmission } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface UrdfTransmission
```

## Public Members

<a id="member-name"></a>
- `readonly name: string` — *Unverified: no doc comment*
<a id="member-joint"></a>
- `readonly joint: string` — *Unverified: no doc comment*
<a id="member-actuator"></a>
- `readonly actuator: string` — *Unverified: no doc comment*
<a id="member-reduction"></a>
- `readonly reduction: number` — *Unverified: no doc comment*
<a id="member-offset"></a>
- `readonly offset: number` — *Unverified: no doc comment*
<a id="member-jointinterfaces"></a>
- `readonly jointInterfaces: readonly string[]` — *Unverified: no doc comment*
<a id="member-actuatorinterfaces"></a>
- `readonly actuatorInterfaces: readonly string[]` — *Unverified: no doc comment*

## See Also

[`commandUrdfActuator`](commandUrdfActuator.md) · [`getUrdfActuatorCoordinate`](getUrdfActuatorCoordinate.md) · [`TransmissionState`](TransmissionState.md) · [`transmissionToActuator`](transmissionToActuator.md) · [`transmissionToJoint`](transmissionToJoint.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-transmission.ts#L9`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/urdf-transmission.ts#L9)

<!-- END GENERATED -->
