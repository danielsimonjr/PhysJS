[PhysJS Reference](../../index.md) / [Collision](index.md) / characterContacts

# characterContacts

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/collision/queries.ts:677`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/queries.ts#L677)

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
- `gap` is the signed surface separation in metres from `Proximity.separation`: negative when the shapes overlap, 0 at touching, positive when clear. A collider yields an entry only when `gap <= margin`, so a positive `margin` sets a metres-wide inclusion band beyond touching.
- `margin` never widens the shapes or the gap: it is only a cutoff, plus the inflator of the query shape's bounding box, which rejects distant colliders. The measured gap is pure geometry, identical to the same pair's `Proximity.separation`.
- `point` is the obstacle's surface witness in absolute world coordinates: `Proximity.pointB`, the point of the obstacle's surface nearest the character. For a half-space obstacle it is the projection of the character's nearest core point onto the boundary plane. Unlike `MoverPlane.point` in `collideMover`, it is not relative to the query position.
- When the two cores coincide, as with concentric circles, no unique separating direction exists. The narrowphase then supplies a fallback unit direction, so the collider still yields an entry, but its `normal` is an arbitrary choice.
- A contact on the back side of a one-sided chain segment, or on a face hidden by an adjacent voxel or by an adjacent `fixInternalEdges` part, yields no entry.
- Sensor colliders count unless `excludeSensors` is set, exactly as in `overlap()`. The remaining `QueryFilter` settings (`excludeBody`, `excludeCollider`, `flags`, `groups`, `types`, `predicate`) restrict the search the same way, and disabled colliders or disabled bodies never count.
- `rotation` in `options` turns the query shape about `position`: an angle `[rad]` about +z in 2-D, or a quaternion `[w, x, y, z]` in 3-D, which is normalized. A turn of `theta` radians about a unit axis `u` is `[cos(theta/2), u * sin(theta/2)]`, by the right-hand rule. The normals and points stay in world axes.
- `options` and `margin` have no defaults; pass `{}` for no options. The shape, `position` and `rotation` are validated first; a half-space mover then throws `RangeError: expected a finite character shape` before the search.
- `characterContacts` does not validate `margin`. A negative margin keeps only the colliders that overlap the shape by at least `-margin`, and a `NaN` margin disables both distance tests, so every collider that passes the filter can yield an entry. `characterContactPatches` throws `RangeError: invalid character margin` in both cases.
- `excludeBody` and `excludeCollider` are compared by number only. A handle that names nothing in `world` excludes nothing and does not throw. Handles carry no world identity, so a handle from another world can exclude an unrelated body or collider.
- Related: `moveCharacter` calls this query for its overlap recovery (`maxRecovery`) and for its support test when `groundPrediction` is set, `characterContactPatches` returns contact manifolds for the same colliders with normals pointing toward the obstacle, and `collideMover` derives translation-constraint planes from the same proximity data.

### TypeScript signatures

```ts
function characterContacts(world: World, shape: ShapeDescriptor, position: NumericInput, options: MoverOptions, margin: number): { collider: ColliderHandle; body: BodyHandle; normal: number[]; gap: number; point: number[]; }[]
```

## Examples

Additional imports for these examples

```ts
import assert from "node:assert/strict";
import { addBody, addCollider, characterContacts, characterContactPatches, collideMover, COLLISION_DEFAULTS, createWorld } from '@danielsimonjr/physjs';
```

### Basic Examples

A circle sunk 0.25 m into a floor plane reports one upward support with a negative gap and the floor-surface witness on the circle's centre line.

**In[1]:=**
```ts
const world = createWorld({ dims: 2 });
const floor = addBody(world, { type: 'static' });
addCollider(world, floor, { shape: { type: 'halfSpace2d', normal: [0, 1] }, density: 1 });
const ball = { type: 'circle', radius: 0.5 };
const supports = characterContacts(world, ball, [3, 0.25], {}, 0.02);
const [support] = supports;
const close = (a, b) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 1e-9);
assert.equal(supports.length, 1);
assert.equal(support.body, floor);
assert.ok(close(support.normal, [0, 1, 0]));
assert.ok(Math.abs(support.gap + 0.25) < 1e-9);
assert.ok(close(support.point, [3, 0]));
const q = (x) => Math.round(x * 1e6) / 1e6;
console.log(JSON.stringify({ body: support.body === floor, normal: support.normal.map(q), gap: q(support.gap), point: support.point.map(q) }));
```
**Out[1]=**
```text
{"body":true,"normal":[0,1,0],"gap":-0.25,"point":[3,0]}
```

With a margin of 0.2 m, a circle that overlaps its right neighbour by 0.1 m and clears the one below by 0.1 m gets one entry per collider, sorted by collider handle.

**In[2]:=**
```ts
const world = createWorld({ dims: 2 });
const obstacles = addBody(world, { type: 'static' });
const rightC = addCollider(world, obstacles, { shape: { type: 'circle', radius: 0.4 }, density: 1, offset: [0.7, 0] });
const belowC = addCollider(world, obstacles, { shape: { type: 'circle', radius: 0.4 }, density: 1, offset: [0, -0.9] });
const mover = { type: 'circle', radius: 0.4 };
const supports = characterContacts(world, mover, [0, 0], {}, 0.2);
const close = (a, b) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 1e-9);
assert.deepEqual(supports.map((s) => s.collider), [rightC, belowC]);
assert.ok(close(supports.map((s) => s.gap), [-0.1, 0.1]));
assert.ok(close(supports[0].normal, [-1, 0, 0]));
assert.ok(close(supports[0].point, [0.3, 0]));
assert.ok(close(supports[1].normal, [0, 1, 0]));
assert.ok(close(supports[1].point, [0, -0.5]));
const q = (x) => Math.round(x * 1e6) / 1e6;
console.log(JSON.stringify(supports.map((s) => ({ right: s.collider === rightC, below: s.collider === belowC, gap: q(s.gap), normal: s.normal.map(q), point: s.point.map(q) }))));
```
**Out[2]=**
```text
[{"right":true,"below":false,"gap":-0.1,"normal":[-1,0,0],"point":[0.3,0]},{"right":false,"below":true,"gap":0.1,"normal":[0,1,0],"point":[0,-0.5]}]
```

### Scope

The rotation option turns the shape about the position: a square that clears the floor by 0.05 m when flat, outside the 0.02 m margin, penetrates it by about 0.157 m at 45 degrees.

**In[3]:=**
```ts
const world = createWorld({ dims: 2 });
const floor = addBody(world, { type: 'static' });
addCollider(world, floor, { shape: { type: 'halfSpace2d', normal: [0, 1] }, density: 1 });
const square = { type: 'rectangle', halfExtents: [0.5, 0.5] };
const flat = characterContacts(world, square, [0, 0.55], {}, 0.02);
const wide = characterContacts(world, square, [0, 0.55], {}, 0.1);
const tilted = characterContacts(world, square, [0, 0.55], { rotation: [Math.PI / 4] }, 0.02);
const close = (a, b) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 1e-9);
assert.equal(flat.length, 0);
assert.ok(Math.abs(wide[0].gap - 0.05) < 1e-9);
assert.equal(tilted.length, 1);
assert.ok(Math.abs(tilted[0].gap - (0.55 - Math.SQRT1_2)) < 1e-9);
assert.ok(Math.abs(tilted[0].gap + 0.157107) < 1e-6);
assert.ok(close(tilted[0].normal, [0, 1, 0]));
assert.ok(close(tilted[0].point, [0, 0]));
const q = (x) => Math.round(x * 1e6) / 1e6;
console.log(JSON.stringify({ flat: flat.length, normal: tilted[0].normal.map(q), gap: q(tilted[0].gap), point: tilted[0].point.map(q) }));
```
**Out[3]=**
```text
{"flat":0,"normal":[0,1,0],"gap":-0.157107,"point":[0,0]}
```

In a 3-D world the rotation is a quaternion `[w, x, y, z]` built from half the angle: a plank turned 90 degrees about z stands on end and its gap to the floor falls from 0.85 m to 0.1 m.

**In[4]:=**
```ts
const world = createWorld({ dims: 3 });
const floor = addBody(world, { type: 'static' });
addCollider(world, floor, { shape: { type: 'halfSpace', normal: [0, 1, 0] }, density: 1 });
const plank = { type: 'box', halfExtents: [1, 0.25, 0.5] };
const half = Math.PI / 4;
const [flat] = characterContacts(world, plank, [0, 1.1, 0], {}, 1);
const [upright] = characterContacts(world, plank, [0, 1.1, 0], { rotation: [Math.cos(half), 0, 0, Math.sin(half)] }, 1);
assert.ok(Math.abs(flat.gap - 0.85) < 1e-9);
assert.ok(Math.abs(upright.gap - 0.1) < 1e-9);
assert.ok(upright.normal.every((x, i) => Math.abs(x - [0, 1, 0][i]) < 1e-9));
assert.equal(upright.point.length, 3);
const q = (x) => Math.round(x * 1e6) / 1e6;
console.log(JSON.stringify({ flat: q(flat.gap), upright: q(upright.gap), normal: upright.normal.map(q) }));
```
**Out[4]=**
```text
{"flat":0.85,"upright":0.1,"normal":[0,1,0]}
```

A sensor collider yields a support like any other; `excludeSensors` removes it from the search.

**In[5]:=**
```ts
const world = createWorld({ dims: 2 });
const zone = addBody(world, { type: 'static' });
const ball = { type: 'circle', radius: 0.4 };
addCollider(world, zone, { shape: ball, density: 1, offset: [0.75, 0] });
addCollider(world, zone, { shape: ball, density: 1, offset: [0, -0.75], sensor: true });
const q = (x) => Math.round(x * 1e6) / 1e6;
const all = characterContacts(world, ball, [0, 0], {}, 0.2);
const solidOnly = characterContacts(world, ball, [0, 0], { excludeSensors: true }, 0.2);
const close = (a, b) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 1e-9);
assert.ok(close(all.map((s) => s.gap), [-0.05, -0.05]));
assert.ok(close(all[0].normal, [-1, 0, 0]));
assert.ok(close(all[0].point, [0.35, 0]));
assert.ok(close(all[1].normal, [0, 1, 0]));
assert.ok(close(all[1].point, [0, -0.35]));
assert.equal(solidOnly.length, 1);
assert.equal(solidOnly[0].collider, all[0].collider);
console.log(JSON.stringify([all.map((s) => ({ gap: q(s.gap), normal: s.normal.map(q), point: s.point.map(q) })), solidOnly.length]));
```
**Out[5]=**
```text
[[{"gap":-0.05,"normal":[-1,0,0],"point":[0.35,0]},{"gap":-0.05,"normal":[0,1,0],"point":[0,-0.35]}],1]
```

### Properties and Relations

The same proximity feeds `collideMover`: there `offset = max(0, -gap)` for this circle on a half-space, and the plane is dropped once the gap exceeds the 1e-9 m tolerance, so a support that is 0.25 m clear shows up only through this query's wider margin.

**In[6]:=**
```ts
const world = createWorld({ dims: 2 });
const floor = addBody(world, { type: 'static' });
addCollider(world, floor, { shape: { type: 'halfSpace2d', normal: [0, 1] }, density: 1 });
const ball = { type: 'circle', radius: 0.5 };
const contact = characterContacts(world, ball, [3, 0.25], {}, 0.02)[0];
const plane = collideMover(world, ball, [3, 0.25])[0];
const hover = characterContacts(world, ball, [3, 0.75], {}, 0.3)[0];
const hoverPlanes = collideMover(world, ball, [3, 0.75]).length;
assert.equal(COLLISION_DEFAULTS.tolerance, 1e-9);
assert.ok(Math.abs(contact.gap + 0.25) < 1e-9);
assert.ok(Math.abs(plane.offset - Math.max(0, -contact.gap)) < 1e-9);
assert.ok(Math.abs(hover.gap - 0.25) < 1e-9);
assert.equal(hoverPlanes, 0);
const q = (x) => Math.round(x * 1e6) / 1e6;
console.log(JSON.stringify({ gap: q(contact.gap), offset: q(plane.offset), hoverGap: q(hover.gap), hoverPlanes }));
```
**Out[6]=**
```text
{"gap":-0.25,"offset":0.25,"hoverGap":0.25,"hoverPlanes":0}
```

`characterContactPatches` reports the same collider with the opposite normal (toward the obstacle) and a list of contact points.

**In[7]:=**
```ts
const world = createWorld({ dims: 2 });
const floor = addBody(world, { type: 'static' });
addCollider(world, floor, { shape: { type: 'halfSpace2d', normal: [0, 1] }, density: 1 });
const ball = { type: 'circle', radius: 0.5 };
const support = characterContacts(world, ball, [3, 0.25], {}, 0.02)[0];
const patch = characterContactPatches(world, ball, [3, 0.25], {}, 0.02)[0];
assert.ok(support.normal.every((x, i) => Math.abs(x - [0, 1, 0][i]) < 1e-9));
assert.ok(patch.normal.every((x, i) => Math.abs(x - [0, -1, 0][i]) < 1e-9));
assert.equal(support.collider, patch.collider);
assert.equal(support.body, patch.body);
assert.equal(patch.contacts.length, 1);
const q = (x) => Math.round(x * 1e6) / 1e6;
console.log(JSON.stringify({ support: support.normal.map(q), patch: patch.normal.map(q), sameCollider: support.collider === patch.collider, sameBody: support.body === patch.body }));
```
**Out[7]=**
```text
{"support":[0,1,0],"patch":[0,-1,0],"sameCollider":true,"sameBody":true}
```

### Possible Issues

A negative margin is accepted and keeps only deep overlaps: for a circle sunk 0.25 m, a margin of -1 finds 0 colliders and a margin of -0.1 finds 1. A circle that is 0.25 m clear is outside a margin of 0.2. A half-space mover is rejected before the search.

**In[8]:=**
```ts
const world = createWorld({ dims: 2 });
const floor = addBody(world, { type: 'static' });
addCollider(world, floor, { shape: { type: 'halfSpace2d', normal: [0, 1] }, density: 1 });
const ball = { type: 'circle', radius: 0.5 };
const counts = [-1, -0.1].map((margin) => characterContacts(world, ball, [3, 0.25], {}, margin).length);
assert.deepEqual(counts, [0, 1]);
const clear = characterContacts(world, ball, [3, 0.75], {}, 0.2);
assert.equal(clear.length, 0);
assert.ok(Math.abs(characterContacts(world, ball, [3, 0.75], {}, 0.3)[0].gap - 0.25) < 1e-9);
let message = '';
try {
  characterContacts(world, { type: 'halfSpace2d', normal: [0, 1] }, [0, 0], {}, 0.02);
} catch (e) {
  message = e.name + ': ' + e.message;
}
assert.equal(message, 'RangeError: expected a finite character shape');
console.log(JSON.stringify(counts));
console.log(JSON.stringify(clear));
console.log(message);
```
**Out[8]=**
```text
[0,1]
[]
RangeError: expected a finite character shape
```

A filter handle from another world is not rejected. The first body of every new world has the same handle number, so excluding the hero of world `a` in world `b` hides the unrelated floor there: 1 support becomes 0.

**In[9]:=**
```ts
const a = createWorld({ dims: 2 });
const b = createWorld({ dims: 2 });
const hero = addBody(a, { type: 'kinematic-position' });
const floor = addBody(b, { type: 'static' });
addCollider(b, floor, { shape: { type: 'halfSpace2d', normal: [0, 1] }, density: 1 });
const ball = { type: 'circle', radius: 0.5 };
assert.equal(hero, floor);
const supports = characterContacts(b, ball, [3, 0.25], {}, 0.02).length;
const foreign = characterContacts(b, ball, [3, 0.25], { excludeBody: hero }, 0.02).length;
assert.equal(supports, 1);
assert.equal(foreign, 0);
console.log(JSON.stringify({ supports, foreign }));
```
**Out[9]=**
```text
{"supports":1,"foreign":0}
```

## See Also

See [`collideMover`](collideMover.md) for the same proximity data as constraint planes, [`characterContactPatches`](characterContactPatches.md) for contact manifolds with the opposite normal convention, [`overlap`](overlap.md) for the touching collider set, [`moveCharacter`](../dynamics/moveCharacter.md) whose ground-prediction and recovery queries call this function, and [`MoverOptions`](MoverOptions.md) for the rotation and filter keys.

[`collideMover`](collideMover.md) · [`characterContactPatches`](characterContactPatches.md) · [`overlap`](overlap.md) · [`moveCharacter`](../dynamics/moveCharacter.md) · [`MoverOptions`](MoverOptions.md)

## Reference

- [Public API index](../../../API.md)
- [Collision category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/collision/queries.ts#L677`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/collision/queries.ts#L677)

<!-- END GENERATED -->
