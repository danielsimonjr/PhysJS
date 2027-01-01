[PhysJS Reference](../../index.md) / [URDF](index.md) / NetworkActuatorMapOptions

# NetworkActuatorMapOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/urdf-network.ts:32`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/urdf-network.ts#L32)

**Usage**

```ts
interface NetworkActuatorMapOptions
```

Optional nullspace pre-tension when mapping joint efforts to an over-actuated actuator space.

## Import

```ts
import type { NetworkActuatorMapOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface NetworkActuatorMapOptions
```

## Public Members

<a id="member-nullspaceeffort"></a>
- `readonly nullspaceEffort?: readonly number[]` — Desired actuator pre-tension vector (length M); projected into ker(R^T) so net joint effort is unchanged.

## See Also

[`commandUrdfTransmissionNetwork`](commandUrdfTransmissionNetwork.md) · [`composeTransmissionNetworks`](composeTransmissionNetworks.md) · [`createTransmissionNetwork`](createTransmissionNetwork.md) · [`getUrdfTransmissionNetworkState`](getUrdfTransmissionNetworkState.md) · [`TransmissionNetwork`](TransmissionNetwork.md) · [`transmissionNetworkFromCoupled`](transmissionNetworkFromCoupled.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-network.ts#L32`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/urdf-network.ts#L32)

<!-- END GENERATED -->
