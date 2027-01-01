[PhysJS Reference](../../index.md) / [URDF](index.md) / transmissionNetworkToJoints

# transmissionNetworkToJoints

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-network.ts:331`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/urdf-network.ts#L331)

**Usage**

```ts
transmissionNetworkToJoints(network, actuatorStates)
```

Transform actuator states (length M) to joint states (length N) via q = R^+ a + offsets, tau_j = R^T tau_a. Positions and speeds that no joint motion can produce (possible when M > N) are projected to the least-squares motion. Power is conserved only for consistent speeds.

## Import

```ts
import { transmissionNetworkToJoints } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function transmissionNetworkToJoints(network: TransmissionNetwork, actuatorStates: readonly TransmissionState[]): TransmissionState[]
```

## See Also

[`commandUrdfTransmissionNetwork`](commandUrdfTransmissionNetwork.md) · [`composeTransmissionNetworks`](composeTransmissionNetworks.md) · [`createTransmissionNetwork`](createTransmissionNetwork.md) · [`getUrdfTransmissionNetworkState`](getUrdfTransmissionNetworkState.md) · [`NetworkActuatorMapOptions`](NetworkActuatorMapOptions.md) · [`TransmissionNetwork`](TransmissionNetwork.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-network.ts#L331`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/urdf-network.ts#L331)

<!-- END GENERATED -->
