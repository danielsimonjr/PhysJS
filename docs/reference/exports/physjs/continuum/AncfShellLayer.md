[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfShellLayer

# AncfShellLayer

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell.ts:108`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/ancf-shell.ts#L108)

**Usage**

```ts
type AncfShellLayer
```

Isotropic or orthotropic three-dimensional elastic ply.

## Import

```ts
import type { AncfShellLayer } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type AncfShellLayer = {
  readonly thickness: number;
  readonly density: number;
  /** In-plane rotation of the material axes, in radians. */
  readonly angle?: number;
  /** Green strain-rate damping coefficient, in seconds. */
  readonly alphaDamp?: number;
} & (
  | { readonly young: number; readonly poisson: number; readonly orthotropic?: never }
  | { readonly orthotropic: AncfBeamOrthotropy; readonly young?: never; readonly poisson?: never }
);
```

## See Also

[`ancfBrickPoint`](ancfBrickPoint.md) · [`AncfShell`](AncfShell.md) · [`AncfShell3423Node`](AncfShell3423Node.md) · [`AncfShell3423Options`](AncfShell3423Options.md) · [`AncfShell3833Node`](AncfShell3833Node.md) · [`AncfShell3833Options`](AncfShell3833Options.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell.ts#L108`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/ancf-shell.ts#L108)

<!-- END GENERATED -->
