[PhysJS Reference](../../index.md) / [URDF](index.md) / TransmissionNetwork

# TransmissionNetwork

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/urdf-network.ts:19`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/urdf-network.ts#L19)

**Usage**

```ts
interface TransmissionNetwork
```

Linear multi-DOF transmission network relating N joints to M >= N actuators:   a = R * (q - offsets),   a_dot = R * q_dot,   tau_j = R^T * tau_a. Supports square N x N drives (differentials, bevel wrists, parallel stages) and over-actuated tendon/cable drives (M > N) via minimum-norm pseudoinverse + nullspace pre-tension.

## Import

```ts
import type { TransmissionNetwork } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface TransmissionNetwork
```

## Public Members

<a id="member-name"></a>
- `readonly name: string` — *Unverified: no doc comment*
<a id="member-joints"></a>
- `readonly joints: readonly string[]` — Ordered joint names (length N >= 1).
<a id="member-actuators"></a>
- `readonly actuators: readonly string[]` — Ordered actuator names (length M >= N).
<a id="member-matrix"></a>
- `readonly matrix: readonly (readonly number[])[]` — Row-major M x N reduction Jacobian R with full column rank N.
<a id="member-offsets"></a>
- `readonly offsets?: readonly number[]` — Joint zero offsets (length N, in joint units). Defaults to zeros.

## See Also

[`commandUrdfTransmissionNetwork`](commandUrdfTransmissionNetwork.md) · [`composeTransmissionNetworks`](composeTransmissionNetworks.md) · [`createTransmissionNetwork`](createTransmissionNetwork.md) · [`getUrdfTransmissionNetworkState`](getUrdfTransmissionNetworkState.md) · [`NetworkActuatorMapOptions`](NetworkActuatorMapOptions.md) · [`transmissionNetworkFromCoupled`](transmissionNetworkFromCoupled.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-network.ts#L19`](https://github.com/danielsimonjr/PhysJS/blob/9482e6462a2e5c962f5d82d0914258fcdd13efaa/functions/src/urdf-network.ts#L19)

<!-- END GENERATED -->
