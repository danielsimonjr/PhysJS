[PhysJS Reference](../../index.md) / [URDF](index.md) / transmissionNetworkToActuators

# transmissionNetworkToActuators

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-network.ts:357`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/urdf-network.ts#L357)

**Usage**

```ts
transmissionNetworkToActuators(network, jointStates, options)
```

Transform joint states (length N) to actuator states (length M) via a = R(q - offsets), tau_a = (R^+)^T tau_j + nullspace.

## Import

```ts
import { transmissionNetworkToActuators } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function transmissionNetworkToActuators(network: TransmissionNetwork, jointStates: readonly TransmissionState[], options?: NetworkActuatorMapOptions): TransmissionState[]
```

## See Also

[`commandUrdfTransmissionNetwork`](commandUrdfTransmissionNetwork.md) · [`composeTransmissionNetworks`](composeTransmissionNetworks.md) · [`createTransmissionNetwork`](createTransmissionNetwork.md) · [`getUrdfTransmissionNetworkState`](getUrdfTransmissionNetworkState.md) · [`NetworkActuatorMapOptions`](NetworkActuatorMapOptions.md) · [`TransmissionNetwork`](TransmissionNetwork.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-network.ts#L357`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/urdf-network.ts#L357)

<!-- END GENERATED -->
