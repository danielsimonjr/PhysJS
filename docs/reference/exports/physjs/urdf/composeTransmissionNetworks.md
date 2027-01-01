[PhysJS Reference](../../index.md) / [URDF](index.md) / composeTransmissionNetworks

# composeTransmissionNetworks

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-network.ts:264`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/urdf-network.ts#L264)

**Usage**

```ts
composeTransmissionNetworks(name, stages)
```

Compose a chain of transmission stages from joint side (stages[0]) to actuator side (stages[last]). Adjacent stages match ports by name, allowing arbitrary port permutation and multi-stage reduction.

## Import

```ts
import { composeTransmissionNetworks } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function composeTransmissionNetworks(name: string, stages: readonly TransmissionNetwork[]): TransmissionNetwork
```

## See Also

[`commandUrdfTransmissionNetwork`](commandUrdfTransmissionNetwork.md) · [`createTransmissionNetwork`](createTransmissionNetwork.md) · [`getUrdfTransmissionNetworkState`](getUrdfTransmissionNetworkState.md) · [`NetworkActuatorMapOptions`](NetworkActuatorMapOptions.md) · [`TransmissionNetwork`](TransmissionNetwork.md) · [`transmissionNetworkFromCoupled`](transmissionNetworkFromCoupled.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-network.ts#L264`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/urdf-network.ts#L264)

<!-- END GENERATED -->
