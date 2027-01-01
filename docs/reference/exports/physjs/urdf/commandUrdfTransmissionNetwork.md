[PhysJS Reference](../../index.md) / [URDF](index.md) / commandUrdfTransmissionNetwork

# commandUrdfTransmissionNetwork

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-network.ts:456`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/urdf-network.ts#L456)

**Usage**

```ts
commandUrdfTransmissionNetwork(robot, network, command?)
```

Submit an atomic multi-actuator command across a general URDF transmission network. Effort commands scale all channels proportionally when any actuator or joint cap saturates, preserving the coupled torque direction. Speed and position commands limit each joint separately, so a limited joint can change the coupled direction. With more actuators than joints, speed and position targets that do not agree use the least-squares joint motion.

## Import

```ts
import { commandUrdfTransmissionNetwork } from '@danielsimonjr/physjs';
```

## Details

- Returns the actuator efforts in effort mode, and the actuator speeds in speed and position mode. The efforts are the accepted command, including a part that cancels between actuators (pre-tension). That part applies no joint load. Omit `command` to release all joints in the network. A rejected command changes nothing.

### TypeScript signatures

```ts
function commandUrdfTransmissionNetwork(robot: UrdfRobot, network: TransmissionNetwork, command?: UrdfTransmissionNetworkCommand): number[] | undefined
```

## See Also

[`composeTransmissionNetworks`](composeTransmissionNetworks.md) · [`createTransmissionNetwork`](createTransmissionNetwork.md) · [`getUrdfTransmissionNetworkState`](getUrdfTransmissionNetworkState.md) · [`NetworkActuatorMapOptions`](NetworkActuatorMapOptions.md) · [`TransmissionNetwork`](TransmissionNetwork.md) · [`transmissionNetworkFromCoupled`](transmissionNetworkFromCoupled.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-network.ts#L456`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/urdf-network.ts#L456)

<!-- END GENERATED -->
