[PhysJS Reference](../../index.md) / [Continuum](index.md) / createWagnerFrame

# createWagnerFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/wagner-frame.ts:304`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/wagner-frame.ts#L304)

**Usage**

```ts
createWagnerFrame(options)
```

`createWagnerFrame(options)` creates a beam frame that includes warping of the sections and the coupling between twist and axial stretch (the Wagner effect). It uses a dense solver.

## Import

```ts
import { createWagnerFrame } from '@danielsimonjr/physjs';
```

## Details

- Each node has 7 degrees of freedom: 3 translations (m), 3 rotations (rad) and the warping slope, which is the twist per length (rad/m).
- `nodes[i]` has a `position` and the optional `fixed` flags and `load` values, 7 each. `prescribed` gives target values for fixed degrees of freedom.
- `elements[i]` has the two `nodes`, an `up` vector and the section data. The section must be centred and must not couple the axes. `polarFourthMoment` is the integral of `(y^2 + z^2)^2` over the area, in m^6.
- `polarFourthMoment` must be at least `(iy + iz)^2 / area`, or the call throws a `RangeError`.
- The result is a plain model object at zero displacement. Use `solveWagnerFrame` for equilibrium and `stepWagnerFrame` for motion.
- More than 256 nodes throw a `RangeError`. Use `createSparseWagnerFrame` for larger frames.
- A nonzero `prescribed` value on a free degree of freedom throws a `RangeError`. An unknown option throws a `TypeError`.

### TypeScript signatures

```ts
function createWagnerFrame(options: WagnerFrameOptions): WagnerFrame
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createWagnerFrame, solveWagnerFrame } from '@danielsimonjr/physjs';
```

### Basic Examples

Create a cantilever with 2 nodes. It has 14 degrees of freedom and 7 of them are free.

**In[1]:=**
```ts
const beam = { young: 1000, shear: 400, area: 0.4, density: 3, iy: 0.003, iz: 0.003, torsion: 0.005, polarFourthMoment: 0.0005, warpingConstant: 0.0005 };
const frame = createWagnerFrame({
  gravity: [0, 0, 0],
  nodes: [
    { position: [0, 0, 0], fixed: Array(7).fill(true) },
    { position: [1, 0, 0],  },
  ],
  elements: [{ ...beam, nodes: [0, 1], up: [0, 1, 0] }],
});
const counts = [frame.displacement.length, frame.free.length];
assert.equal(frame.type, 'wagner-frame');
assert.deepEqual(counts, [14, 7]);
console.log(frame.type, counts);
```
**Out[1]=**
```text
wagner-frame [14,7]
```

### Scope

Pull the free end with 40 N along x. The equilibrium meets `EA (e + 1.5 e^2 + 0.5 e^3) = 40` with `EA` = 400 N, so the extension is 0.088034 m.

**In[2]:=**
```ts
const beam = { young: 1000, shear: 400, area: 0.4, density: 3, iy: 0.003, iz: 0.003, torsion: 0.005, polarFourthMoment: 0.0005, warpingConstant: 0.0005 };
const frame = createWagnerFrame({
  gravity: [0, 0, 0],
  nodes: [
    { position: [0, 0, 0], fixed: Array(7).fill(true) },
    { position: [1, 0, 0], fixed: [false, true, true, true, true, true, true], load: [40, 0, 0, 0, 0, 0, 0] },
  ],
  elements: [{ ...beam, nodes: [0, 1], up: [0, 1, 0] }],
});
solveWagnerFrame(frame);
const e = frame.displacement[7];
const force = 400 * (e + 1.5 * e ** 2 + 0.5 * e ** 3);
assert.ok(Math.abs(force - 40) < 1e-4 && Math.abs(e - 0.088034) < 1e-6);
console.log(e.toFixed(6));
```
**Out[2]=**
```text
0.088034
```

### Properties and Relations

A twisted member shortens when its free end can move along the axis. This is the Wagner effect. The end moves toward the support.

**In[3]:=**
```ts
const beam = { young: 1000, shear: 400, area: 0.4, density: 3, iy: 0.003, iz: 0.003, torsion: 0.005, polarFourthMoment: 0.0005, warpingConstant: 0.0005 };
const frame = createWagnerFrame({
  gravity: [0, 0, 0],
  nodes: [
    { position: [0, 0, 0], fixed: Array(7).fill(true) },
    { position: [1, 0, 0], fixed: [false, true, true, false, true, true, true], load: [0, 0, 0, 1, 0, 0, 0] },
  ],
  elements: [{ ...beam, nodes: [0, 1], up: [0, 1, 0] }],
});
solveWagnerFrame(frame);
const [axial, twist] = [frame.displacement[7], frame.displacement[10]];
assert.ok(twist > 0 && axial < 0);
console.log(twist > 0, axial < 0);
```
**Out[3]=**
```text
true true
```

### Possible Issues

A fourth moment that is too small throws. For this section the minimum is 0.006^2 / 0.4 = 0.00009 m^6.

**In[4]:=**
```ts
const beam = { young: 1000, shear: 400, area: 0.4, density: 3, iy: 0.003, iz: 0.003, torsion: 0.005, polarFourthMoment: 0.00008, warpingConstant: 0.0005 };
const minimum = (beam.iy + beam.iz) ** 2 / beam.area;
let message = '';
try {
  createWagnerFrame({ nodes: [{ position: [0, 0, 0] }, { position: [1, 0, 0] }], elements: [{ ...beam, nodes: [0, 1], up: [0, 1, 0] }] });
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.ok(Math.abs(minimum - 0.00009) < 1e-12);
assert.equal(message, 'RangeError: polarFourthMoment must be at least (iy+iz)² / area');
console.log(minimum.toFixed(5), message);
```
**Out[4]=**
```text
0.00009 RangeError: polarFourthMoment must be at least (iy+iz)² / area
```

The dense model has a limit of 256 nodes. A model with 257 nodes throws.

**In[5]:=**
```ts
const nodes = Array.from({ length: 257 }, (_, i) => ({ position: [i, 0, 0] }));
let message = '';
try {
  createWagnerFrame({ nodes, elements: [] });
} catch (error) {
  message = error.name + ': ' + error.message;
}
assert.equal(nodes.length, 257);
assert.equal(message, 'RangeError: Expected at most 256 nodes in a dense Wagner model');
console.log(message);
```
**Out[5]=**
```text
RangeError: Expected at most 256 nodes in a dense Wagner model
```

## See Also

See [`solveWagnerFrame`](solveWagnerFrame.md) for equilibrium, [`stepWagnerFrame`](stepWagnerFrame.md) for motion, [`createSparseWagnerFrame`](createSparseWagnerFrame.md) for large frames, and [`createWarpingFrame`](createWarpingFrame.md) for the linear model.

[`solveWagnerFrame`](solveWagnerFrame.md) · [`stepWagnerFrame`](stepWagnerFrame.md) · [`createSparseWagnerFrame`](createSparseWagnerFrame.md) · [`createWarpingFrame`](createWarpingFrame.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/wagner-frame.ts#L304`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/continuum/wagner-frame.ts#L304)

<!-- END GENERATED -->
