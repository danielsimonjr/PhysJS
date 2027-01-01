[PhysJS Reference](../../index.md) / [URDF](index.md) / UrdfTransmissionNetworkCommand

# UrdfTransmissionNetworkCommand

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/urdf-network.ts:38`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/urdf-network.ts#L38)

**Usage**

```ts
type UrdfTransmissionNetworkCommand
```

Atomic command in actuator order across a general URDF transmission network.

## Import

```ts
import type { UrdfTransmissionNetworkCommand } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type UrdfTransmissionNetworkCommand = {
  /** Actuator targets (length M). */
  readonly target: readonly number[];
  /** Optional per-joint effort limits (length N, nonnegative). */
  readonly maxJointEffort?: readonly number[];
} & (
  | {
      readonly mode: 'effort';
      /** Optional per-actuator effort limits (length M, nonnegative). */
      readonly maxEffort?: readonly number[];
    }
  | { readonly mode: 'speed' }
  | { readonly mode: 'position'; readonly dt: number }
);
```

## See Also

[`commandUrdfTransmissionNetwork`](commandUrdfTransmissionNetwork.md) · [`composeTransmissionNetworks`](composeTransmissionNetworks.md) · [`createTransmissionNetwork`](createTransmissionNetwork.md) · [`getUrdfTransmissionNetworkState`](getUrdfTransmissionNetworkState.md) · [`NetworkActuatorMapOptions`](NetworkActuatorMapOptions.md) · [`TransmissionNetwork`](TransmissionNetwork.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf-network.ts#L38`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/urdf-network.ts#L38)

<!-- END GENERATED -->
