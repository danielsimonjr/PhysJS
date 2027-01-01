[PhysJS Reference](../../index.md) / [URDF](index.md) / getUrdfTransmissionNetworkState

# getUrdfTransmissionNetworkState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-network.ts:412`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/urdf-network.ts#L412)

**Usage**

```ts
getUrdfTransmissionNetworkState(robot, network, jointEfforts?, options?)
```

Read live joint and actuator states across a general URDF transmission network. Without `jointEfforts`, the effort is the reaction of the joint motor in the last step. Effort mode uses no joint motor, so supply `jointEfforts` to report an applied effort.

## Import

```ts
import { getUrdfTransmissionNetworkState } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function getUrdfTransmissionNetworkState(robot: UrdfRobot, network: TransmissionNetwork, jointEfforts?: readonly number[], options?: NetworkActuatorMapOptions): { readonly joints: readonly TransmissionState[]; readonly actuators: readonly TransmissionState[]; }
```

## See Also

[`commandUrdfTransmissionNetwork`](commandUrdfTransmissionNetwork.md) · [`composeTransmissionNetworks`](composeTransmissionNetworks.md) · [`createTransmissionNetwork`](createTransmissionNetwork.md) · [`NetworkActuatorMapOptions`](NetworkActuatorMapOptions.md) · [`TransmissionNetwork`](TransmissionNetwork.md) · [`transmissionNetworkFromCoupled`](transmissionNetworkFromCoupled.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-network.ts#L412`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/urdf-network.ts#L412)

<!-- END GENERATED -->
