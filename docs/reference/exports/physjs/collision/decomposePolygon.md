[PhysJS Reference](../../index.md) / [Collision](index.md) / decomposePolygon

# decomposePolygon

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/decomposition.ts:242`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/decomposition.ts#L242)

**Usage**

```ts
decomposePolygon(vertices, options?)
```

`decomposePolygon(vertices, options?)` splits one simple polygon, with optional holes, into convex `ColliderDescriptor` pieces in the source frame. Each piece is centred on its own mass and is ready for `addColliders`, `principalCompound` or a scenario asset.

## Import

```ts
import { decomposePolygon } from '@danielsimonjr/physjs';
```

## Details

- `vertices` takes `[x, y]` rows, a flat `number[]` of packed coordinates, or a packed typed array such as `Float64Array`. Consecutive vertices form the edges, and the last vertex joins the first. You can omit or repeat the closing vertex. A ring with fewer than three vertices, not counting a repeated closing vertex, throws `RangeError('expected at least three polygon vertices')`. A packed list that is empty or has an odd length throws `RangeError('incomplete vertex coordinates')`. A non-finite coordinate throws a `RangeError` that names it, for example `vertices[5] must be a finite number; got NaN`.
- The winding can be clockwise or counterclockwise. These boundaries throw `RangeError`: a repeated consecutive vertex (`degenerate polygon edge`), edges that fold back over each other (`overlapping polygon edges`), loops that cross or touch (`polygon loops must not intersect or touch`), and a vertex that the loops use more than once (`expected closed polygon loops`). A polygon that is flat along one axis throws `flat or degenerate input`.
- `options.holes` is an array of vertex rings, each with either winding. Every hole must lie strictly inside the outer boundary and strictly outside every other hole. A hole in the wrong place throws `RangeError('holes must lie inside the outer loop and outside one another')`. A hole that crosses or touches another loop throws one of the boundary errors. If `holes` is not an array, the call throws `TypeError('expected an array of holes')`. If `options` is `null`, an array or not an object, the call throws a `TypeError`.
- The other options are the shared decomposition controls. `density` is a positive number with default 1, and every part receives it. `maxConvexHulls` is a positive safe integer with default 4096; a partition that needs more pieces throws `RangeError('maxConvexHulls exceeded')`. `fixInternalEdges` must be boolean. The call copies the material fields (`friction`, `rollingResistance`, `rollingFriction`, `spinningFriction`, `restitution`) and the interaction fields (such as `contributesMass`, `enabled`, `sensor`, `collisionGroups` and `solverGroups`) to every part, but does not check their values. `addColliders` checks them. An unknown key throws a `TypeError` that names the key.
- Each part has a `shape` and an `offset`. The `offset` is the centre of the part in the input coordinates, and `addColliders` reads it as a displacement in body coordinates. An axis-aligned rectangular part has the type `rectangle` with `halfExtents`. Every other part has the type `polygon`, with counterclockwise `vertices` relative to its centroid. If the total area of the parts differs from the source area by more than a relative `1e-7`, the call throws `RangeError('convex parts do not preserve source measure')`.
- The call moves the loops to the corner of their common bounding box and scales them by its longest side before it cuts them. This keeps precision for polygons far from the origin. The repository tests an L shape near `[1e7, 2e7]`, with its area and centroid correct to about 1e-7.
- `convexDecomposition` with `dims: 2` uses the same partition code on indexed segments. For the same edges in the same order it returns the same descriptors. It fills nested loops by the even-odd rule, so it also accepts an island in a hole, which `decomposePolygon` rejects.
- You can attach the parts directly to a static body. A dynamic body needs its centre of mass at the body origin, so pass the parts through `principalCompound` first, or create the body with `massFrame: 'automatic'`.

### TypeScript signatures

```ts
function decomposePolygon(vertices: DecompositionVertices, options?: PolygonDecompositionOptions): ColliderDescriptor[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, addColliders, convexDecomposition, createWorld, decomposePolygon, getMass, pointQuery, principalCompound } from '@danielsimonjr/physjs';
import assert from "node:assert/strict";
```

### Basic Examples

Split an L-shaped frame into its two convex rectangles.

**In[1]:=**
```ts
const L = [[0, 0], [3, 0], [3, 1], [1, 1], [1, 3], [0, 3]];
const parts = decomposePolygon(L);
const near = (a, b) => a.length === b.length && a.every((x, k) => Math.abs(x - b[k]) < 1e-12);
assert.equal(parts.length, 2);
assert.ok(near(parts[0].offset, [0.5, 1.5]) && near(parts[0].shape.halfExtents, [0.5, 1.5]));
assert.ok(near(parts[1].offset, [2, 0.5]) && near(parts[1].shape.halfExtents, [1, 0.5]));
console.log(parts.length);
console.log(JSON.stringify(parts.map((p) => p.shape.type)));
```
**Out[1]=**
```text
2
["rectangle","rectangle"]
```

Cut a 6 by 4 panel with two 1 by 2 holes. The parts form one compound body: the area is 20, so the mass at density 2 is 40, and the centre of mass is at `[3, 2]`.

**In[2]:=**
```ts
const outer = [[0, 0], [6, 0], [6, 4], [0, 4], [0, 0]];
const holes = [[[1, 1], [2, 1], [2, 3], [1, 3]], [[4, 1], [4, 3], [5, 3], [5, 1]]];
const parts = decomposePolygon(outer, { holes, density: 2, friction: 0.35 });
const w = createWorld({ dims: 2 });
const frame = principalCompound(w, parts);
const body = addBody(w, { type: 'dynamic', position: frame.position, rotation: frame.rotation });
addColliders(w, body, frame.colliders);
const massOk = Math.abs(getMass(w, body) - 40) < 1e-9;
const centreOk = Math.abs(frame.position[0] - 3) < 1e-9 && Math.abs(frame.position[1] - 2) < 1e-9;
assert.equal(massOk, true);
assert.equal(centreOk, true);
console.log(massOk);
console.log(centreOk);
```
**Out[2]=**
```text
true
true
```

### Scope

Packed typed-array input with the opposite winding and a repeated closing vertex gives the same two rectangles.

**In[3]:=**
```ts
const parts = decomposePolygon(new Float64Array([0, 3, 1, 3, 1, 1, 3, 1, 3, 0, 0, 0, 0, 3]));
const near = (a, b) => a.length === b.length && a.every((x, k) => Math.abs(x - b[k]) < 1e-12);
assert.equal(parts.length, 2);
assert.ok(near(parts[0].offset, [0.5, 1.5]) && near(parts[0].shape.halfExtents, [0.5, 1.5]));
assert.ok(near(parts[1].offset, [2, 0.5]) && near(parts[1].shape.halfExtents, [1, 0.5]));
console.log(parts.length + ' ' + parts.every((p) => p.shape.type === 'rectangle'));
```
**Out[3]=**
```text
2 true
```

This convex square needs no cut. It comes back as one rectangle, and `offset` is its centre in the source frame.

**In[4]:=**
```ts
const parts = decomposePolygon([[0, 0], [2, 0], [2, 2], [0, 2]]);
assert.equal(parts.length, 1);
assert.deepEqual(parts[0].shape.halfExtents, [1, 1]);
assert.deepEqual(parts[0].offset, [1, 1]);
console.log(parts[0].shape.type, JSON.stringify(parts[0].shape.halfExtents), JSON.stringify(parts[0].offset));
```
**Out[4]=**
```text
rectangle [1,1] [1,1]
```

### Properties and Relations

`convexDecomposition` with `dims: 2` uses the same partition code, so the same edges in the same order give identical descriptors.

**In[5]:=**
```ts
const L = [[0, 0], [3, 0], [3, 1], [1, 1], [1, 3], [0, 3]];
const edges = L.flatMap((_, i) => [i, (i + 1) % L.length]);
const a = convexDecomposition(L, edges, { dims: 2, density: 2, friction: 0.35 });
const b = decomposePolygon(L, { density: 2, friction: 0.35 });
assert.equal(b.length, 2);
assert.deepEqual(a, b);
console.log(JSON.stringify(a) === JSON.stringify(b));
```
**Out[5]=**
```text
true
```

Attach the parts to a static body. Point queries find no collider in a hole, one collider in the web between the holes, and no collider outside the panel.

**In[6]:=**
```ts
const outer = [[0, 0], [6, 0], [6, 4], [0, 4]];
const holes = [[[1, 1], [2, 1], [2, 3], [1, 3]], [[4, 1], [4, 3], [5, 3], [5, 1]]];
const parts = decomposePolygon(outer, { holes });
const w = createWorld({ dims: 2 });
addColliders(w, addBody(w, { type: 'static' }), parts);
const counts = [[1.5, 2], [3, 2], [6.5, 2]].map((p) => pointQuery(w, p).length);
assert.deepEqual(counts, [0, 1, 0]);
assert.equal(pointQuery(w, [4.5, 2]).length, 0);
console.log(counts.join(' '));
```
**Out[6]=**
```text
0 1 0
```

### Possible Issues

The call checks the input form before it cuts the polygon. An incomplete packed list, a non-finite coordinate and a ring with only two vertices all throw.

**In[7]:=**
```ts
const report = (vertices) => {
  try {
    decomposePolygon(vertices);
    return 'accepted';
  } catch (e) {
    return e.name + ': ' + e.message;
  }
};
const lines = [[1, 2, 3], [0, 0, 1, 0, 0, NaN], [[0, 0], [1, 0]]].map(report);
assert.deepEqual(lines, [
  'RangeError: incomplete vertex coordinates',
  'RangeError: vertices[5] must be a finite number; got NaN',
  'RangeError: expected at least three polygon vertices',
]);
for (const line of lines) console.log(line);
```
**Out[7]=**
```text
RangeError: incomplete vertex coordinates
RangeError: vertices[5] must be a finite number; got NaN
RangeError: expected at least three polygon vertices
```

A loop must not cross itself, and a hole must lie strictly inside the outer loop.

**In[8]:=**
```ts
const L = [[0, 0], [3, 0], [3, 1], [1, 1], [1, 3], [0, 3]];
const report = (fn) => {
  try {
    fn();
    return 'accepted';
  } catch (e) {
    return e.name + ': ' + e.message;
  }
};
const lines = [
  report(() => decomposePolygon([[0, 0], [2, 2], [0, 2], [2, 0]])),
  report(() => decomposePolygon(L, { holes: [[[1.5, 1.5], [2, 1.5], [1.5, 2]]] })),
];
assert.deepEqual(lines, [
  'RangeError: polygon loops must not intersect or touch',
  'RangeError: holes must lie inside the outer loop and outside one another',
]);
for (const line of lines) console.log(line);
```
**Out[8]=**
```text
RangeError: polygon loops must not intersect or touch
RangeError: holes must lie inside the outer loop and outside one another
```

The call checks the piece budget, `density`, `fixInternalEdges` and the option names.

**In[9]:=**
```ts
const L = [[0, 0], [3, 0], [3, 1], [1, 1], [1, 3], [0, 3]];
const failure = (options) => {
  try {
    decomposePolygon(L, options);
  } catch (e) {
    return e;
  }
  throw new Error('expected a failure');
};
const lines = [{ maxConvexHulls: 1 }, { maxConvexHulls: 1.5 }, { density: 0 }, { fixInternalEdges: 'yes' }].map((options) => {
  const e = failure(options);
  return e.name + ': ' + e.message;
});
assert.deepEqual(lines, [
  'RangeError: maxConvexHulls exceeded',
  'RangeError: maxConvexHulls must be a positive integer',
  'RangeError: density must be a finite number > 0; got 0',
  'TypeError: fixInternalEdges must be boolean',
]);
const unknown = failure({ bogus: 1 });
const named = unknown.message.startsWith('decomposition options has no field "bogus"');
assert.equal(unknown.name, 'TypeError');
assert.equal(named, true);
for (const line of lines) console.log(line);
console.log(named);
```
**Out[9]=**
```text
RangeError: maxConvexHulls exceeded
RangeError: maxConvexHulls must be a positive integer
RangeError: density must be a finite number > 0; got 0
TypeError: fixInternalEdges must be boolean
true
```

Some errors appear only when you attach the parts. `decomposePolygon` accepts a negative friction, and it does not move the parts to the centre of mass. `addColliders` rejects both on these bodies.

**In[10]:=**
```ts
const L = [[0, 0], [3, 0], [3, 1], [1, 1], [1, 3], [0, 3]];
const w = createWorld({ dims: 2 });
const attach = (type, parts) => {
  try {
    addColliders(w, addBody(w, { type }), parts);
    return 'accepted';
  } catch (e) {
    return e.name + ': ' + e.message;
  }
};
const rough = decomposePolygon(L, { friction: -1 });
assert.equal(rough.length, 2);
const lines = [attach('static', rough), attach('dynamic', decomposePolygon(L))];
assert.deepEqual(lines, [
  'RangeError: friction must be a finite number >= 0; got -1',
  'RangeError: compound centre of mass must be the body origin; use addColliders or contributesMass: false',
]);
for (const line of lines) console.log(line);
```
**Out[10]=**
```text
RangeError: friction must be a finite number >= 0; got -1
RangeError: compound centre of mass must be the body origin; use addColliders or contributesMass: false
```

## See Also

See [`convexDecomposition`](convexDecomposition.md) for the indexed-segment variant that also accepts nested loops, [`principalCompound`](../world/principalCompound.md) and [`addColliders`](../world/addColliders.md) for the use of the returned parts, and [`decomposeMesh`](decomposeMesh.md) for the 3-D triangle-mesh entry point.

[`convexDecomposition`](convexDecomposition.md) · [`principalCompound`](../world/principalCompound.md) · [`addColliders`](../world/addColliders.md) · [`decomposeMesh`](decomposeMesh.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/decomposition.ts#L242`](https://github.com/danielsimonjr/PhysJS/blob/c2a5fe87df13e4d756c2db4a6c5b78fc26c4e3ea/functions/src/collision/decomposition.ts#L242)

<!-- END GENERATED -->
