[PhysJS Reference](../../index.md) / [Collision](index.md) / decomposePolygon

# decomposePolygon

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/decomposition.ts:198`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/decomposition.ts#L198)

**Usage**

```ts
decomposePolygon(vertices, options?)
```

`decomposePolygon(vertices, options?)` splits one simple polygon, given as consecutive coordinate rows, into convex `ColliderDescriptor` pieces in the source frame, optionally cutting around disjoint holes, with each piece centred on its own mass and ready for `addColliders`, `principalCompound` or a scenario asset.

## Import

```ts
import { decomposePolygon } from '@danielsimonjr/physjs';
```

## Details

- `vertices` takes `[x, y]` rows, a flat `number[]` of packed coordinates, or a packed typed array such as `Float64Array`. Consecutive vertices form the edges and the closing edge is implied; the closing vertex may be omitted or repeated. Fewer than three distinct vertices throws `RangeError('expected at least three polygon vertices')`; an odd-length flat list throws `RangeError('incomplete vertex coordinates')`; a non-finite coordinate throws `RangeError` naming the coordinate (for example `vertices[5] must be a finite number; got NaN`).
- Winding does not matter: clockwise and counterclockwise loops produce the same convex pieces. Zero-length edges, overlapping collinear edges and self-intersections all throw `RangeError` (for example `polygon loops must not intersect or touch`, `overlapping polygon edges`, `degenerate polygon edge`).
- `options.holes` is an array of additional vertex rings, each in either winding. Every hole must lie strictly inside the outer boundary and strictly outside every other hole, or the call throws `RangeError('holes must lie inside the outer loop and outside one another')`. Holes that intersect or touch another loop throw like bad boundaries. An option object must be a plain object; an array is a `TypeError`.
- Options are the shared decomposition controls: `density` (positive number, default 1, spread into every part), `contributesMass`, `fixInternalEdges` (boolean; any other type is a `TypeError('fixInternalEdges must be boolean')`), `maxConvexHulls` (positive safe integer, default 4096; a partition that needs more pieces throws `RangeError('maxConvexHulls exceeded')` instead of overfilling a gap), the material fields `friction`, `rollingResistance`, `rollingFriction`, `spinningFriction`, `restitution`, and other collider keys such as `enabled`, `sensor`, `collisionGroups` or `solverGroups`. Any other key is a `TypeError` naming the field (`decomposition options has no field "..."`).
- Each returned `ColliderDescriptor` carries the requested material fields plus a `shape` and a world-frame `offset` in the input coordinates. Aligned rectangular cells come back as `type: 'rectangle'` with `halfExtents`; every other piece comes back as `type: 'polygon'` with explicit `vertices` stored about that piece's own centroid, so `offset` carries the translation back into the source frame. The summed piece area must preserve the source area within a relative `1e-7`, or the call throws `RangeError('convex parts do not preserve source measure')`.
- Work happens in a frame translated to the loop's bounding-box origin and scaled by its longest side, so large translated coordinates (around 1e7 and beyond) split without numerical loss, and the pieces pass `validateShape`.
- `convexDecomposition` with `dims: 2` runs the same partition path when no nested shells are involved, and produces descriptors identical to `decomposePolygon` on the same geometry and options. Consume the returned parts through `principalCompound` (which recentres and reports the compound frame) plus `addColliders`, or `addColliders` directly on a body.

### TypeScript signatures

```ts
function decomposePolygon(vertices: DecompositionVertices, options?: PolygonDecompositionOptions): ColliderDescriptor[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, addColliders, convexDecomposition, createWorld, decomposePolygon, getMass, pointQuery, principalCompound } from '@danielsimonjr/physjs';
```

### Basic Examples

Split an L-shaped frame into its two convex rectangles.

**In[1]:=**
```ts
const L = [[0, 0], [3, 0], [3, 1], [1, 1], [1, 3], [0, 3]];
const parts = decomposePolygon(L);
console.log(parts.length);
console.log(JSON.stringify(parts.map((p) => p.shape.type)));
```
**Out[1]=**
```text
2
["rectangle","rectangle"]
```

Cut a panel with two holes: the parts rebuild one compound body whose total mass is the source area times the density.

**In[2]:=**
```ts
const outer = [[0, 0], [6, 0], [6, 4], [0, 4], [0, 0]];
const holes = [[[1, 1], [2, 1], [2, 3], [1, 3]], [[4, 1], [4, 3], [5, 3], [5, 1]]];
const parts = decomposePolygon(outer, { holes, density: 2, friction: 0.35 });
const w = createWorld({ dims: 2 });
const frame = principalCompound(w, parts);
const body = addBody(w, { type: 'dynamic', position: frame.position, rotation: frame.rotation });
addColliders(w, body, frame.colliders);
console.log(Math.abs(getMass(w, body) - 40) < 1e-9);
console.log(Math.abs(frame.position[0] - 3) < 1e-9 && Math.abs(frame.position[1] - 2) < 1e-9);
```
**Out[2]=**
```text
true
true
```

### Scope

Packed typed-array input with a repeated closing vertex and the opposite winding gives the same two rectangles.

**In[3]:=**
```ts
const parts = decomposePolygon(new Float64Array([0, 3, 1, 3, 1, 1, 3, 1, 3, 0, 0, 0]));
console.log(parts.length + ' ' + parts.every((p) => p.shape.type === 'rectangle'));
```
**Out[3]=**
```text
2 true
```

A convex input needs no cut and comes back as a single rectangle centred in the source frame.

**In[4]:=**
```ts
const parts = decomposePolygon([[0, 0], [2, 0], [2, 2], [0, 2]]);
console.log(parts[0].shape.type, JSON.stringify(parts[0].shape.halfExtents), JSON.stringify(parts[0].offset));
```
**Out[4]=**
```text
rectangle [1,1] [1,1]
```

### Properties and Relations

The routine runs the same 2-D partition path as convexDecomposition with dims: 2, so the descriptor lists agree exactly.

**In[5]:=**
```ts
const L = [[0, 0], [3, 0], [3, 1], [1, 1], [1, 3], [0, 3]];
const edges = L.flatMap((_, i) => [i, (i + 1) % L.length]);
const a = convexDecomposition(L, edges, { dims: 2, density: 2, friction: 0.35 });
const b = decomposePolygon(L, { density: 2, friction: 0.35 });
console.log(JSON.stringify(a) === JSON.stringify(b));
```
**Out[5]=**
```text
true
```

The parts attach to a static body with addColliders; point queries read the holes as empty space and the web between them as solid.

**In[6]:=**
```ts
const outer = [[0, 0], [6, 0], [6, 4], [0, 4]];
const holes = [[[1, 1], [2, 1], [2, 3], [1, 3]], [[4, 1], [4, 3], [5, 3], [5, 1]]];
const parts = decomposePolygon(outer, { holes });
const w = createWorld({ dims: 2 });
addColliders(w, addBody(w, { type: 'static' }), parts);
console.log(pointQuery(w, [1.5, 2]).length + ' ' + pointQuery(w, [3, 2]).length + ' ' + pointQuery(w, [6.5, 2]).length);
```
**Out[6]=**
```text
0 1 0
```

### Possible Issues

Input shapes are checked before any partitioning: incomplete packed lists, non-finite coordinates and rings shorter than three vertices all throw.

**In[7]:=**
```ts
try {
  decomposePolygon([1, 2, 3]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  decomposePolygon([0, 0, 1, 0, 0, NaN]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  decomposePolygon([[0, 0], [1, 0]]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[7]=**
```text
RangeError: incomplete vertex coordinates
RangeError: vertices[5] must be a finite number; got NaN
RangeError: expected at least three polygon vertices
```

Boundary integrity is enforced: loops must not intersect, and holes must sit strictly inside the outer loop and outside one another.

**In[8]:=**
```ts
const L = [[0, 0], [3, 0], [3, 1], [1, 1], [1, 3], [0, 3]];
try {
  decomposePolygon([[0, 0], [2, 2], [0, 2], [2, 0]]);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  decomposePolygon(L, { holes: [[[1.5, 1.5], [2, 1.5], [1.5, 2]]] });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[8]=**
```text
RangeError: polygon loops must not intersect or touch
RangeError: holes must lie inside the outer loop and outside one another
```

The piece budget and every option type are enforced.

**In[9]:=**
```ts
const L = [[0, 0], [3, 0], [3, 1], [1, 1], [1, 3], [0, 3]];
try {
  decomposePolygon(L, { maxConvexHulls: 1 });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  decomposePolygon(L, { maxConvexHulls: 1.5 });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  decomposePolygon(L, { density: 0 });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  decomposePolygon(L, { fixInternalEdges: 'yes' });
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
try {
  decomposePolygon(L, { bogus: 1 });
} catch (e) {
  console.log(e.message.startsWith('decomposition options has no field "bogus"'));
}
```
**Out[9]=**
```text
RangeError: maxConvexHulls exceeded
RangeError: maxConvexHulls must be a positive integer
RangeError: density must be a finite number > 0; got 0
TypeError: fixInternalEdges must be boolean
true
```

## See Also

See [`convexDecomposition`](convexDecomposition.md) for the indexed-segment variant that also accepts nested shells, [`principalCompound`](principalCompound.md) and [`addColliders`](addColliders.md) for consuming the returned parts, and [`decomposeMesh`](decomposeMesh.md) for the 3-D triangle-mesh entry point.

[`convexDecomposition`](convexDecomposition.md) · [`principalCompound`](../world/principalCompound.md) · [`addColliders`](../world/addColliders.md) · [`decomposeMesh`](decomposeMesh.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/decomposition.ts#L198`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/decomposition.ts#L198)

<!-- END GENERATED -->
