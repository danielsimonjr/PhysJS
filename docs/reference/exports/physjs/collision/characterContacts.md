[PhysJS Reference](../../index.md) / [Collision](index.md) / characterContacts

# characterContacts

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:378`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L378)

**Usage**

```ts
characterContacts(world, shape, position, options, margin)
```

`characterContacts(world, shape, position, options, margin)` collects one support entry per nearby collider whose surface gap to the finite `shape` placed at `position` is at most `margin` (metres), sorted by collider handle; each entry carries the unit support normal pointing away from the obstacle, the signed gap and the world-frame obstacle witness point.

## Import

```ts
import { characterContacts } from '@danielsimonjr/physjs';
```

## Details

- Each entry holds `{ collider, body, normal, gap, point }` and results sort by ascending collider handle. `normal` is a unit vector pointing away from the obstacle, toward the character (the negation of the mover-to-obstacle `Proximity` normal). It always has 3 components, even in a 2-D world where the z component is forced to 0. `point` is sliced to the world's dimension (2 entries in a 2-D world).
- `gap` is the signed surface separation in metres from `Proximity.separation`: negative when the shapes overlap, 0 at touching, positive when clear. A collider yields an entry only when `gap <= margin`, so `margin` sets a metres-wide inclusion band beyond touching.
- `margin` never widens the shapes or the gap: it is only a cutoff, plus the inflator of the broadphase AABB used to reject distant colliders. The measured gap is pure geometry, identical to the same pair's `Proximity.separation`.
- `point` is the obstacle's surface witness in absolute world coordinates: `Proximity.pointB`, the obstacle's surface point nearest the character's core (the deepest point of the obstacle in the character on overlap). For a half-space obstacle it is the projection of the character's nearest core point onto the boundary plane. Unlike `MoverPlane.point` in `collideMover`, it is not relative to the query position.
- A collider also drops out when its separating direction falls under the tolerance (1e-9 m, `COLLISION_DEFAULTS.tolerance`) and `unit` yields no axis, so a pair with no stable normal inside the margin band contributes no entry.
- Sensor colliders count unless `excludeSensors` is set, exactly as in `overlap()`. The remaining `QueryFilter` settings (`excludeBody`, `excludeCollider`, `flags`, `groups`, `types`, `predicate`) restrict the search the same way, and disabled colliders or disabled bodies never count.
- `rotation` in `options` tilts the query shape about `position`: an angle in 2-D or a normalized `[w, x, y, z]` quaternion in 3-D. The normals and points stay in world axes.
- The shape's and the position's dimensionality are validated first; a half-space mover throws `RangeError: expected a finite character shape` before the search. Like `overlap()`, `characterContacts` does not validate `margin` — a negative margin silently excludes every collider, while `characterContactPatches` throws `RangeError` in the same case.
- Related: `moveCharacter` calls this query for its recovery projections and zero-gap support checks (`supports(gap)` in `moveCharacter`), `characterContactPatches` returns the same proximity as full manifolds with normals pointing toward the obstacle, and `collideMover` derives translation-constraint planes from the same proximity data.

### TypeScript signatures

```ts
function characterContacts(world: World, shape: ShapeDescriptor, position: NumericInput, options: MoverOptions, margin: number): any[]
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, characterContacts, characterContactPatches, collideMover, createWorld } from '@danielsimonjr/physjs';
```

### Basic Examples

A circle sunk 0.25 m into a floor plane reports one upward support with a negative gap and the floor-surface witness on the circle's centre line.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const floor = addBody(world, { type: 'static' });
addCollider(world, floor, { shape: { type: 'halfSpace2d', normal: [0, 1] }, density: 1 });
const ball = { type: 'circle', radius: 0.5 };
const [support] = characterContacts(world, ball, [3, 0.25], {}, 0.02);
const q = (x) => Math.round(x * 1e6) / 1e6;
console.log(JSON.stringify({ body: support.body === floor, normal: support.normal.map(q), gap: q(support.gap), point: support.point.map(q) }));
```
**Out[1]=**
```text
{"body":true,"normal":[0,1,0],"gap":-0.25,"point":[3,0]}
```

A circle wedged between a neighbour on the right and one below gets one entry per collider, sorted by collider handle; the overlap gap is negative and the clear neighbour sits within the margin.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
const obstacles = addBody(world, { type: 'static' });
const rightC = addCollider(world, obstacles, { shape: { type: 'circle', radius: 0.4 }, density: 1, offset: [0.7, 0] });
const belowC = addCollider(world, obstacles, { shape: { type: 'circle', radius: 0.4 }, density: 1, offset: [0, -0.9] });
const mover = { type: 'circle', radius: 0.4 };
const supports = characterContacts(world, mover, [0, 0], {}, 0.2);
const q = (x) => Math.round(x * 1e6) / 1e6;
console.log(JSON.stringify(supports.map((s) => ({ right: s.collider === rightC, below: s.collider === belowC, gap: q(s.gap), normal: s.normal.map(q), point: s.point.map(q) }))));
```
**Out[2]=**
```text
[{"right":true,"below":false,"gap":-0.1,"normal":[-1,0,0],"point":[0.3,0]},{"right":false,"below":true,"gap":0.1,"normal":[0,1,0],"point":[0,-0.5]}]
```

### Scope

The rotation option tilts the shape about the position: a square that clears the floor flat by 0.05 m picks up 0.157 m of penetration at 45 degrees.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const floor = addBody(world, { type: 'static' });
addCollider(world, floor, { shape: { type: 'halfSpace2d', normal: [0, 1] }, density: 1 });
const square = { type: 'rectangle', halfExtents: [0.5, 0.5] };
const flat = characterContacts(world, square, [0, 0.55], {}, 0.02);
const tilted = characterContacts(world, square, [0, 0.55], { rotation: [Math.PI / 4] }, 0.02);
const q = (x) => Math.round(x * 1e6) / 1e6;
console.log(JSON.stringify({ flat: flat.length, normal: tilted[0].normal.map(q), gap: q(tilted[0].gap), point: tilted[0].point.map(q) }));
```
**Out[3]=**
```text
{"flat":0,"normal":[0,1,0],"gap":-0.157107,"point":[0,0]}
```

A sensor collider yields a support like any other; `excludeSensors` removes it from the search.

**In[4]:=**
```ts
const world = createWorld({ dims: 2 });
const zone = addBody(world, { type: 'static' });
const ball = { type: 'circle', radius: 0.4 };
addCollider(world, zone, { shape: ball, density: 1, offset: [0.75, 0] });
addCollider(world, zone, { shape: ball, density: 1, offset: [0, -0.75], sensor: true });
const q = (x) => Math.round(x * 1e6) / 1e6;
const all = characterContacts(world, ball, [0, 0], {}, 0.2);
const solidOnly = characterContacts(world, ball, [0, 0], { excludeSensors: true }, 0.2);
console.log(JSON.stringify([all.map((s) => ({ gap: q(s.gap), normal: s.normal.map(q), point: s.point.map(q) })), solidOnly.length]));
```
**Out[4]=**
```text
[[{"gap":-0.05,"normal":[-1,0,0],"point":[0.35,0]},{"gap":-0.05,"normal":[0,1,0],"point":[0,-0.35]}],1]
```

### Properties and Relations

The same proximity feeds `collideMover`: there `offset = max(0, -gap)` and the plane is dropped once the gap exceeds the 1e-9 tolerance, so a support hovering 0.25 m clear shows up only through this query's wider margin.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
const floor = addBody(world, { type: 'static' });
addCollider(world, floor, { shape: { type: 'halfSpace2d', normal: [0, 1] }, density: 1 });
const ball = { type: 'circle', radius: 0.5 };
const contact = characterContacts(world, ball, [3, 0.25], {}, 0.02)[0];
const plane = collideMover(world, ball, [3, 0.25])[0];
const hover = characterContacts(world, ball, [3, 0.75], {}, 0.3)[0];
const q = (x) => Math.round(x * 1e6) / 1e6;
console.log(JSON.stringify({ gap: q(contact.gap), offset: q(plane.offset), hoverGap: q(hover.gap), hoverPlanes: collideMover(world, ball, [3, 0.75]).length }));
```
**Out[5]=**
```text
{"gap":-0.25,"offset":0.25,"hoverGap":0.25,"hoverPlanes":0}
```

`characterContactPatches` reports the same collider with the opposite normal (toward the obstacle) and full contact manifolds at the same handles.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
const floor = addBody(world, { type: 'static' });
addCollider(world, floor, { shape: { type: 'halfSpace2d', normal: [0, 1] }, density: 1 });
const ball = { type: 'circle', radius: 0.5 };
const support = characterContacts(world, ball, [3, 0.25], {}, 0.02)[0];
const patch = characterContactPatches(world, ball, [3, 0.25], {}, 0.02)[0];
const q = (x) => Math.round(x * 1e6) / 1e6;
console.log(JSON.stringify({ support: support.normal.map(q), patch: patch.normal.map(q), sameCollider: support.collider === patch.collider, sameBody: support.body === patch.body }));
```
**Out[6]=**
```text
{"support":[0,1,0],"patch":[0,-1,0],"sameCollider":true,"sameBody":true}
```

### Possible Issues

A negative margin silently empties the result, a clear gap beyond the margin reports nothing, and a half-space mover is rejected before the search.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
const floor = addBody(world, { type: 'static' });
addCollider(world, floor, { shape: { type: 'halfSpace2d', normal: [0, 1] }, density: 1 });
const ball = { type: 'circle', radius: 0.5 };
console.log(JSON.stringify(characterContacts(world, ball, [3, 0.25], {}, -1)));
console.log(JSON.stringify(characterContacts(world, ball, [3, 0.75], {}, 0.2)));
try {
  characterContacts(world, { type: 'halfSpace2d', normal: [0, 1] }, [0, 0], {}, 0.02);
} catch (e) {
  console.log(e.name + ': ' + e.message);
}
```
**Out[7]=**
```text
[]
[]
RangeError: expected a finite character shape
```

## See Also

See [`collideMover`](collideMover.md) for the same proximity data as constraint planes, [`characterContactPatches`](characterContactPatches.md) for full contact manifolds with the opposite normal convention, [`overlap`](overlap.md) for the touching collider set, [`moveCharacter`](../dynamics/moveCharacter.md) whose support and recovery queries call this function, and [`MoverOptions`](MoverOptions.md) for the rotation and filter keys.

[`collideMover`](collideMover.md) · [`characterContactPatches`](characterContactPatches.md) · [`overlap`](overlap.md) · [`moveCharacter`](../dynamics/moveCharacter.md) · [`MoverOptions`](MoverOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L378`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/collision/queries.ts#L378)

<!-- END GENERATED -->
