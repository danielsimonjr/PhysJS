[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfCableLineOptions

# AncfCableLineOptions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** interface · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-discovery.ts:17`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/ancf-discovery.ts#L17)

**Usage**

```ts
interface AncfCableLineOptions
```

Integrate twice with half weights. Each source interval has two Gauss stations. Topology is always based on the complete network.

## Import

```ts
import type { AncfCableLineOptions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
interface AncfCableLineOptions
```

## Public Members

<a id="member-maxspacing"></a>
- `readonly maxSpacing: number` — Maximum nominal interval length (m).
<a id="member-elements"></a>
- `readonly elements?: readonly number[]` — Only these spans can contact each other. Defaults to all.
<a id="member-scope"></a>
- `readonly scope?: "all" | "within" | "between"` — Use all pairs, only self-contact or only inter-strand contact.
<a id="member-exclusionlength"></a>
- `readonly exclusionLength?: number` — Exclude nearby spans on the same strand up to this shortest material path length between endpoints (m). Default one diameter. Shared nodes are always excluded.

## See Also

[`AncfCableCandidate`](AncfCableCandidate.md) · [`AncfCableDiscovery`](AncfCableDiscovery.md) · [`AncfCableLineReport`](AncfCableLineReport.md) · [`discoverAncfCablePairs`](discoverAncfCablePairs.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-discovery.ts#L17`](https://github.com/danielsimonjr/PhysJS/blob/72095b66a3dab1e6a152000e201644c4bb0faec0/functions/src/continuum/ancf-discovery.ts#L17)

<!-- END GENERATED -->
