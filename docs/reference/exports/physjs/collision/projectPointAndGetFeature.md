[PhysJS Reference](../../index.md) / [Collision](index.md) / projectPointAndGetFeature

# projectPointAndGetFeature

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:609`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L609)

**Usage**

```ts
projectPointAndGetFeature(world, point, filter?)
```

`projectPointAndGetFeature(world, point, filter?)` returns the nearest surface point of the nearest collider, measured by absolute distance from either side of the boundary, with the outward `normal`, the `signedDistance` (negative in the interior), the owning `collider` and `body` handles and the local core `feature` behind the surface point, or `undefined` when no collider matches the filter.

## Import

```ts
import { projectPointAndGetFeature } from '@danielsimonjr/physjs';
```

## Details

- Visits every enabled collider of the scene in handle order and returns the winning boundary projection: an object carrying `feature` (the local core feature — a `vertex`, an `edge` or a `face`, with optional `vertices` and `weights` that index `shape.vertices`), `localPoint` and `point` in metres, the unit outward `normal`, `signedDistance` (negative in the interior), `distance = |signedDistance|`, `inside` (`signedDistance <= 0`, so the boundary counts as inside), and the `collider` and `body` handles.
- The search is by nearest boundary from either side: an interior point reports the wall it is nearest, with a negative `signedDistance` and a positive `distance` measured from inside, where the solid search of `projectPoint` collapses an interior point to `distance: 0`, the query point itself and a zero normal. `projectPoint(world, point, { solid: false })` delegates to this function.
- The feature ids describe the sharp core of the shape: `borderRadius` moves `point` and `localPoint` onto the rounding at `q + borderRadius * normal`, and `signedDistance = coreGap - borderRadius` for a rounded shape.
- Tie rule: colliders at an equal absolute distance resolve to the lowest collider handle.
- Sensors join the search by default. The filter accepts every `QueryFilter` rule: `flags` (bitwise OR of `QueryFilterFlags`, validated as an integer from 0 to 0x1f or `RangeError: flags contains an invalid mask`), `excludeBody`, `excludeCollider`, `excludeSensors`, `groups`, `types` and `predicate`.
- Half-spaces have no finite extent: a point on either side projects to its perpendicular foot on the plane, and a point on the solid side is inside.
- In a 2-D world `point` takes `[x, y]` and the returned triples keep three components with `z = 0`. A non-integer or out-of-range `flags` throws `RangeError: flags contains an invalid mask`; a non-finite component throws `RangeError: point[k] must be a finite number; got NaN`; a wrong-length `point` throws `TypeError: point must be an array of N numbers`.
- `createQueryIndex(world).projectPointAndGetFeature(point, filter?)` runs the same query over a captured copy of the scene; pose and shape edits leave the capture stale until `index.refresh()`.

### TypeScript signatures

```ts
function projectPointAndGetFeature(world: World, point: NumericInput, filter?: QueryFilter): FeatureProjection | undefined
```

## Examples

Additional imports for these examples

```ts
import { projectPointAndGetFeature, projectPoint, createWorld, addBody, addCollider, createQueryIndex, setPosition } from '@danielsimonjr/physjs';
```

### Basic Examples

The nearest surface of a disc 2 m away sits 1.75 m from the query, on the line between them.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
addCollider(world, addBody(world, { type: 'static', position: [2, 0] }), {
  shape: { type: 'circle', radius: 0.25 },
  density: 1,
});
const hit = projectPointAndGetFeature(world, [0, 0]);
console.log(hit.distance, hit.inside, hit.signedDistance);
console.log(JSON.stringify(hit.point), JSON.stringify(hit.localPoint), JSON.stringify(hit.normal));
console.log(JSON.stringify(hit.feature));
```
**Out[1]=**
```text
1.75 false 1.75
[1.75,0,0] [-0.25,0,0] [-1,0,0]
{"type":"face","id":0}
```

An interior point reports the wall it is nearest, with the signed depth in the interior.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'circle', radius: 3 }, density: 1 });
const hit = projectPointAndGetFeature(world, [0.5, 0]);
console.log(hit.distance, hit.inside, hit.signedDistance);
console.log(JSON.stringify(hit.point), JSON.stringify(hit.normal));
console.log(JSON.stringify(hit.feature));
```
**Out[2]=**
```text
2.5 true -2.5
[3,0,0] [1,0,0]
{"type":"face","id":0}
```

On a box the face, the edge and the corner each name their core feature.

**In[3]:=**
```ts
const world = createWorld({ dims: 3 });
addCollider(world, addBody(world, { type: 'static' }), {
  shape: { type: 'box', halfExtents: [1, 0.5, 0.5] },
  density: 1,
});
const face = projectPointAndGetFeature(world, [3, 0, 0]);
const edge = projectPointAndGetFeature(world, [3, 0.5, 0]);
const corner = projectPointAndGetFeature(world, [3, 1, 2]);
console.log(face.distance, JSON.stringify(face.feature));
console.log(edge.distance, JSON.stringify(edge.feature));
console.log(JSON.stringify(corner.feature));
```
**Out[3]=**
```text
2 {"type":"face","id":0}
2 {"type":"edge","id":2}
{"type":"vertex","id":0}
```

### Scope

With no collider in the scene the query returns undefined; one covering disc makes the origin an interior point.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
console.log(projectPointAndGetFeature(world, [0, 0]));
addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'circle', radius: 1 }, density: 1 });
console.log(projectPointAndGetFeature(world, [0, 0]).inside);
```
**Out[4]=**
```text
undefined
true
```

The filter rules pick by body type, exactly as in the other scene queries.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
const ground = addCollider(world, addBody(world, { type: 'static', position: [0, 0] }), {
  shape: { type: 'circle', radius: 0.5 },
  density: 1,
});
addCollider(world, addBody(world, { type: 'dynamic', position: [5, 0] }), {
  shape: { type: 'circle', radius: 1 },
  density: 1,
});
const hit = projectPointAndGetFeature(world, [0, 0]);
console.log(hit.collider === ground, hit.distance);
const dynamic = projectPointAndGetFeature(world, [0, 0], { types: ['dynamic'] });
console.log(dynamic.distance, JSON.stringify(dynamic.point));
```
**Out[5]=**
```text
true 0.5
4 [4,0,0]
```

### Properties and Relations

Inside a solid, the solid search of projectPoint collapses the point onto itself; the feature query finds the nearest wall instead.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
addCollider(world, addBody(world, { type: 'static' }), { shape: { type: 'circle', radius: 3 }, density: 1 });
const solid = projectPoint(world, [0.5, 0]);
const surface = projectPointAndGetFeature(world, [0.5, 0]);
console.log(solid.distance, JSON.stringify(solid.point), JSON.stringify(solid.normal));
console.log(surface.distance, surface.inside, surface.signedDistance);
console.log(JSON.stringify(surface.point), JSON.stringify(surface.normal));
```
**Out[6]=**
```text
0 [0.5,0,0] [0,0,0]
2.5 true -2.5
[3,0,0] [1,0,0]
```

On a polygon edge the feature carries vertices and weights that index shape.vertices, and the weights interpolate to the witness on the edge.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
addCollider(world, addBody(world, { type: 'static' }), {
  shape: {
    type: 'polygon',
    vertices: [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ],
  },
  density: 1,
});
const hit = projectPointAndGetFeature(world, [3, 0]);
console.log(hit.distance, JSON.stringify(hit.point), JSON.stringify(hit.normal));
console.log(JSON.stringify(hit.feature));
```
**Out[7]=**
```text
2 [1,0,0] [1,0,0]
{"type":"face","id":1,"vertices":[1,2],"weights":[0.5,0.5]}
```

Two colliders at the same absolute distance resolve to the first one, the lowest handle.

**In[8]:=**
```ts
const world = createWorld({ dims: 2 });
const first = addCollider(world, addBody(world, { type: 'static', position: [-1, 0] }), {
  shape: { type: 'circle', radius: 0.5 },
  density: 1,
});
addCollider(world, addBody(world, { type: 'static', position: [1, 0] }), {
  shape: { type: 'circle', radius: 0.5 },
  density: 1,
});
const hit = projectPointAndGetFeature(world, [0, 0]);
console.log(hit.collider === first, hit.distance);
```
**Out[8]=**
```text
true 0.5
```

A half-space has no finite extent: either side of the plane projects to the perpendicular foot, and the buried point is inside.

**In[9]:=**
```ts
const world = createWorld({ dims: 2 });
addCollider(world, addBody(world, { type: 'static' }), {
  shape: { type: 'halfSpace2d', normal: [0, 1] },
  density: 1,
});
const above = projectPointAndGetFeature(world, [0, 2]);
const buried = projectPointAndGetFeature(world, [0, -3]);
console.log(above.distance, JSON.stringify(above.point), JSON.stringify(above.normal));
console.log(buried.distance, buried.inside, JSON.stringify(buried.point), JSON.stringify(buried.normal));
```
**Out[9]=**
```text
2 [0,0,0] [0,1,0]
3 true [0,0,0] [0,1,0]
```

The captured query index goes stale across pose edits until index.refresh() re-captures the scene.

**In[10]:=**
```ts
const world = createWorld({ dims: 2 });
const body = addBody(world, { type: 'static', position: [2, 0] });
addCollider(world, body, { shape: { type: 'circle', radius: 0.25 }, density: 1 });
const index = createQueryIndex(world);
console.log(index.projectPointAndGetFeature([0, 0]).distance);
setPosition(world, body, [4, 0]);
console.log(index.projectPointAndGetFeature([0, 0]).distance);
index.refresh();
console.log(index.projectPointAndGetFeature([0, 0]).distance);
console.log(JSON.stringify(index.projectPointAndGetFeature([0, 0])) === JSON.stringify(projectPointAndGetFeature(world, [0, 0])));
```
**Out[10]=**
```text
1.75
1.75
3.75
true
```

### Possible Issues

Options validate before any query work: a non-finite point, an invalid flags mask and a wrong-length point throw; an empty scene returns undefined.

**In[11]:=**
```ts
const world = createWorld({ dims: 2 });
const attempt = (run) => {
  try {
    run();
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
attempt(() => projectPointAndGetFeature(world, [NaN, 0]));
attempt(() => projectPointAndGetFeature(world, [0, 0], { flags: 32 }));
attempt(() => projectPointAndGetFeature(world, [0, 0, 0]));
console.log(projectPointAndGetFeature(world, [0, 0]));
```
**Out[11]=**
```text
RangeError: point[0] must be a finite number; got NaN
RangeError: flags contains an invalid mask
TypeError: point must be an array of 2 numbers; got [0,0,0]
undefined
```

The absolute distance reaches any collider wall, so an unfiltered query can land on a sensor nested inside the containing solid; narrow it with the filter.

**In[12]:=**
```ts
const world = createWorld({ dims: 3 });
const body = addBody(world, { type: 'static' });
addCollider(world, body, { shape: { type: 'sphere', radius: 10 }, density: 1 });
const inner = addCollider(world, body, { shape: { type: 'sphere', radius: 1 }, density: 1, sensor: true });
const tied = addCollider(world, body, { shape: { type: 'sphere', radius: 1 }, density: 1 });
addCollider(world, body, {
  shape: { type: 'halfSpace', normal: [0, 1, 0] },
  density: 1,
  offset: [0, 4, 0],
});
const p = [0, 0.5, 0];
console.log(projectPointAndGetFeature(world, p).collider === inner);
console.log(projectPointAndGetFeature(world, p, { excludeSensors: true }).collider === tied);
console.log(
  projectPointAndGetFeature(world, p, { excludeCollider: tied, excludeSensors: true }).collider ===
    4
);
```
**Out[12]=**
```text
true
true
true
```

The feature ids describe the sharp core: a rounded rectangle reports the face the core keeps and puts the surface point on the rounding at q + borderRadius * normal.

**In[13]:=**
```ts
const world = createWorld({ dims: 2 });
addCollider(world, addBody(world, { type: 'static' }), {
  shape: { type: 'roundedRectangle', halfExtents: [1, 1], borderRadius: 0.25 },
  density: 1,
});
const hit = projectPointAndGetFeature(world, [3, 0]);
console.log(hit.distance, hit.inside, hit.signedDistance);
console.log(JSON.stringify(hit.point), JSON.stringify(hit.localPoint), JSON.stringify(hit.normal));
console.log(JSON.stringify(hit.feature));
```
**Out[13]=**
```text
1.75 false 1.75
[1.25,0,0] [1.25,0,0] [1,0,0]
{"type":"face","id":0}
```

## See Also

See [`projectPoint`](projectPoint.md) for the solid-mode search this surface search mirrors, [`pointQuery`](pointQuery.md) for the containment query, [`overlap`](overlap.md) for the boolean overlap test, and [`createQueryIndex`](createQueryIndex.md) for the captured-index wrapper.

[`projectPoint`](projectPoint.md) · [`pointQuery`](pointQuery.md) · [`overlap`](overlap.md) · [`createQueryIndex`](createQueryIndex.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L609`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L609)

<!-- END GENERATED -->
