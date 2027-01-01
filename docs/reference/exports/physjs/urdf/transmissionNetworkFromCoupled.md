[PhysJS Reference](../../index.md) / [URDF](index.md) / transmissionNetworkFromCoupled

# transmissionNetworkFromCoupled

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf-network.ts:238`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/urdf-network.ts#L238)

**Usage**

```ts
transmissionNetworkFromCoupled(tx)
```

Convert an existing 2x2 coupled URDF transmission (differential or fourBar) into a TransmissionNetwork.

## Import

```ts
import { transmissionNetworkFromCoupled } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function transmissionNetworkFromCoupled(tx: UrdfCoupledTransmission): TransmissionNetwork
```

## See Also

[`commandUrdfTransmissionNetwork`](commandUrdfTransmissionNetwork.md) · [`composeTransmissionNetworks`](composeTransmissionNetworks.md) · [`createTransmissionNetwork`](createTransmissionNetwork.md) · [`getUrdfTransmissionNetworkState`](getUrdfTransmissionNetworkState.md) · [`NetworkActuatorMapOptions`](NetworkActuatorMapOptions.md) · [`TransmissionNetwork`](TransmissionNetwork.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-network.ts#L238`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/urdf-network.ts#L238)

<!-- END GENERATED -->
