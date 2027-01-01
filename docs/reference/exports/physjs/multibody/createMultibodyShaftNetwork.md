[PhysJS Reference](../../index.md) / [Multibody](index.md) / createMultibodyShaftNetwork

# createMultibodyShaftNetwork

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/scene-shafts.ts:25`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/multibody/scene-shafts.ts#L25)

**Usage**

```ts
createMultibodyShaftNetwork(ports, devices)
```

Bind the same named device descriptors used by scenarios to revolute links. Assembly fixes the tooth phases. Reuse the result on each shared step.

## Import

```ts
import { createMultibodyShaftNetwork } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function createMultibodyShaftNetwork(ports: Readonly<Record<string, { readonly scene: MultibodyScene; readonly link: string; }>>, devices: MultibodyShaftDevices): MultibodyShaftNetwork
```

## See Also

[`MultibodyShaftNetwork`](MultibodyShaftNetwork.md) · [`multibodyShaftNetworkState`](multibodyShaftNetworkState.md) · [`MultibodyShaftNetworkState`](MultibodyShaftNetworkState-type-2.md) · [`setMultibodyShaftClutch`](setMultibodyShaftClutch.md) · [`setMultibodyShaftNetworkEngine`](setMultibodyShaftNetworkEngine.md) · [`setMultibodyShaftNetworkGearbox`](setMultibodyShaftNetworkGearbox.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/scene-shafts.ts#L25`](https://github.com/danielsimonjr/PhysJS/blob/64cc4ec349bb72382bc6f2fa7a79356782bc45ac/functions/src/multibody/scene-shafts.ts#L25)

<!-- END GENERATED -->
