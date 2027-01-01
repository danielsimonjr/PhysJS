[PhysJS Reference](../../index.md) / [Continuum](index.md) / ancfCableFrameReactions

# ancfCableFrameReactions

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-cable-frame.ts:124`](https://github.com/danielsimonjr/PhysJS/blob/4d4d39311a0a9e50789e7e63fb135d521469f811/functions/src/continuum/ancf-cable-frame.ts#L124)

**Usage**

```ts
ancfCableFrameReactions(c)
```

Read reactions after a successful equilibrium solve or step, in frame order.

## Import

```ts
import { ancfCableFrameReactions } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
function ancfCableFrameReactions(c: Cable): AncfCableFrameReaction[]
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { ancfCableFrameReactions, createAncfCable, solveAncfCable } from '@danielsimonjr/physjs';
```

### Basic Examples

Solve a cable with a root frame and read the force that balances an axial tip load.

**In[1]:=**
```ts
const cable = createAncfCable({
  nodes: [
    { position: [0, 0, 0], slope: [1, 0, 0] },
    { position: [2, 0, 0], slope: [1, 0, 0] },
  ],
  elements: [{ nodes: [0, 1], young: 100000, area: 0.01, inertia: 0.0001, density: 500 }],
  frames: [{ node: 0, position: [0, 0, 0], direction: [1, 0, 0] }],
});

const load = 2;
cable.load[6] = load;
solveAncfCable(cable, { absoluteTolerance: 1e-10, relativeTolerance: 1e-10 });
const [root] = ancfCableFrameReactions(cable);
assert.equal(root!.node, 0);
assert.ok(Math.abs(root!.force[0]! + load) < 1e-8);
console.log(root!.node, root!.force[0]!.toFixed(6));
```
**Out[1]=**
```text
0 -2.000000
```

### Scope

Read two unloaded frame reactions in the same order as the frame definitions.

**In[2]:=**
```ts
const cable = createAncfCable({
  nodes: [
    { position: [0, 0, 0], slope: [1, 0, 0] },
    { position: [2, 0, 0], slope: [1, 0, 0] },
  ],
  elements: [{ nodes: [0, 1], young: 100000, area: 0.01, inertia: 0.0001, density: 500 }],
  frames: [{ node: 1, position: [2, 0, 0] }, { node: 0, position: [0, 0, 0] }],
});

solveAncfCable(cable);
const frames = ancfCableFrameReactions(cable);
assert.deepEqual(frames.map(({ node }) => node), [1, 0]);
for (const { force } of frames) assert.ok(Math.hypot(...force) < 1e-12);
console.log(frames.map(({ node, force }) => [node, Math.hypot(...force)]));
```
**Out[2]=**
```text
[ [ 1, 3.535453372232676e-14 ], [ 0, 3.535453372232676e-14 ] ]
```

### Properties and Relations

Prescribe a tip twist. Its reaction equals the torsional rigidity times the twist per unit length.

**In[3]:=**
```ts
const cable = createAncfCable({
  nodes: [
    { position: [0, 0, 0], slope: [1, 0, 0] },
    { position: [2, 0, 0], slope: [1, 0, 0] },
  ],
  elements: [{ nodes: [0, 1], young: 100000, area: 0.01, inertia: 0.0001, density: 500, shear: 1000, torsion: 0.002 }],
  frames: [{ node: 0, position: [0, 0, 0], direction: [1, 0, 0], twist: 0 }, { node: 1, position: [2, 0, 0], twist: 0.5 }],
});

solveAncfCable(cable);
const [root, tip] = ancfCableFrameReactions(cable);
const expected = 1000 * 0.002 * 0.5 / 2;
assert.ok(Math.abs(root!.twistTorque + expected) < 1e-10);
assert.ok(Math.abs(tip!.twistTorque - expected) < 1e-10);
console.log(root!.twistTorque.toFixed(3), tip!.twistTorque.toFixed(3));
```
**Out[3]=**
```text
-0.500 0.500
```

## See Also

[`AncfCableFrame`](AncfCableFrame.md) · [`AncfCableFrameReaction`](AncfCableFrameReaction.md) · [`AncfCableGuide`](AncfCableGuide.md) · [`setAncfCableFrames`](setAncfCableFrames.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-cable-frame.ts#L124`](https://github.com/danielsimonjr/PhysJS/blob/4d4d39311a0a9e50789e7e63fb135d521469f811/functions/src/continuum/ancf-cable-frame.ts#L124)

<!-- END GENERATED -->
