[PhysJS Reference](../../index.md) / [URDF](index.md) / urdfCollisionBounds

# urdfCollisionBounds

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/urdf.ts:693`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/urdf.ts#L693)

**Usage**

```ts
urdfCollisionBounds(robot, name?)
```

`urdfCollisionBounds(robot, name?)` computes the world-space axis-aligned bounding box (`Aabb`) spanning all colliders on the entire robot (when `name` is omitted) or on the physical body owning link `name`. Returns `undefined` if no colliders are present.

## Import

```ts
import { urdfCollisionBounds } from '@danielsimonjr/physjs';
```

## Details

- When `name` is omitted, unions `colliderAabb(robot.world, collider)` over every collider attached to any body in `robot.bodies`.
- The result is a union of per-collider boxes, so it can be larger than the geometry. For example, a `convexHull` mesh collider uses a box that is symmetric about the hull centroid.
- When `name` is provided, maps it through `robot.linkOwners.get(name)` so passing a welded massless child link selects its owning physical body (including all colliders merged into that body).
- Returns `{ min: [minX, minY, minZ], max: [maxX, maxY, maxZ] }` in world metres, or `undefined` when the selected body or robot has zero collision shapes.
- Throws `RangeError` (`unknown URDF link <name>`) when `name` is supplied and not present in `robot.linkOwners`.

### TypeScript signatures

```ts
function urdfCollisionBounds(robot: UrdfRobot, name?: string): Aabb | undefined
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { importUrdf, urdfCollisionBounds } from '@danielsimonjr/physjs';
```

### Basic Examples

Compute the world-space AABB of a robot containing a single `2 x 1 x 0.5` m box collider.

**In[1]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const doc = {
  documentElement: el('robot', { name: 'boxbot' },
    el('link', { name: 'base' },
      el('collision', {}, el('geometry', {}, el('box', { size: '2 1 0.5' })))
    )
  )
};
const robot = importUrdf(doc);
const bounds = urdfCollisionBounds(robot);
assert.deepEqual(bounds.min, [-1, -0.5, -0.25]);
assert.deepEqual(bounds.max, [1, 0.5, 0.25]);
console.log(JSON.stringify(bounds.min), JSON.stringify(bounds.max));
```
**Out[1]=**
```text
[-1,-0.5,-0.25] [1,0.5,0.25]
```

### Scope

Pass a specific link name to query one physical body, or a welded child link name to query its owning physical body.

**In[2]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const doc = {
  documentElement: el('robot', { name: 'two-part' },
    el('link', { name: 'base' },
      el('collision', {}, el('geometry', {}, el('sphere', { radius: '0.5' })))
    ),
    el('link', { name: 'sensor' },
      el('collision', {}, el('geometry', {}, el('sphere', { radius: '0.25' })))
    ),
    el('joint', { name: 'weld', type: 'fixed' },
      el('origin', { xyz: '2 0 0' }),
      el('parent', { link: 'base' }),
      el('child', { link: 'sensor' })
    )
  )
};
const robot = importUrdf(doc);
const byBase = urdfCollisionBounds(robot, 'base');
const bySensor = urdfCollisionBounds(robot, 'sensor');
assert.deepEqual(byBase, bySensor);
assert.deepEqual(bySensor.min, [-0.5, -0.5, -0.5]);
assert.deepEqual(bySensor.max, [2.25, 0.5, 0.5]);
console.log(JSON.stringify(bySensor.min), JSON.stringify(bySensor.max));
```
**Out[2]=**
```text
[-0.5,-0.5,-0.5] [2.25,0.5,0.5]
```

### Properties and Relations

A robot or link without `<collision>` elements has no bounds and returns `undefined`.

**In[3]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const robot = importUrdf({
  documentElement: el('robot', { name: 'empty' }, el('link', { name: 'base' }))
});
const all = urdfCollisionBounds(robot);
const one = urdfCollisionBounds(robot, 'base');
assert.equal(all, undefined);
assert.equal(one, undefined);
console.log(all, one);
```
**Out[3]=**
```text
undefined undefined
```

### Possible Issues

Passing an unknown link name throws `RangeError`.

**In[4]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const robot = importUrdf({
  documentElement: el('robot', { name: 'r' }, el('link', { name: 'base' }))
});
let errName = '';
try {
  urdfCollisionBounds(robot, 'ghost');
} catch (e) {
  errName = e.name;
}
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`importUrdf`](importUrdf.md) to build the robot and [`urdfLinkPose`](urdfLinkPose.md) for link transforms.

[`importUrdf`](importUrdf.md) · [`urdfLinkPose`](urdfLinkPose.md) · [`colliderAabb`](../collision/colliderAabb.md)

## Reference

- [Public API index](../../../API.md)
- [URDF category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/urdf.ts#L693`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/urdf.ts#L693)

<!-- END GENERATED -->
