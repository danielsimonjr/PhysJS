[PhysJS Reference](../../index.md) / [Multibody](index.md) / multibodyFromUrdf

# multibodyFromUrdf

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/integration.ts:20`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/multibody/integration.ts#L20)

**Usage**

```ts
multibodyFromUrdf(robot)
```

`multibodyFromUrdf(robot)` converts an imported `UrdfRobot` from its authored home pose into a reduced-coordinate `Multibody` (supporting `hinge`, `prismatic`, `fixed` joints, mimic graphs, limits, and static or floating roots).

## Import

```ts
import { multibodyFromUrdf } from '@danielsimonjr/physjs';
```

## Details

- Reads `robot.scenario` directly so it is independent of any subsequent motion of `robot.world`. Static roots anchor child links directly in world coordinates; dynamic roots become a `floatingBase`.
- Preserves joint limits, initial home angles/offsets from mimic graphs, principal inertias, and world gravity.
- Throws `RangeError("unsupported multibody URDF joint")` if any imported joint is not `hinge`, `prismatic` or `fixed`. URDF `planar` and `floating` joints import as `generic` joints and are rejected.

### TypeScript signatures

```ts
function multibodyFromUrdf(robot: UrdfRobot): Multibody
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { forwardKinematics, importUrdf, multibodyFromUrdf } from '@danielsimonjr/physjs';
```

### Basic Examples

Convert a fixed-base URDF arm into a reduced-coordinate `Multibody` and check its COM pose.

**In[1]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const urdfDoc = {
  documentElement: el('robot', { name: 'arm' },
    el('link', { name: 'base' }),
    el('link', { name: 'link1' },
      el('inertial', {},
        el('origin', { xyz: '0.5 0 0' }),
        el('mass', { value: '2' }),
        el('inertia', { ixx: '0.2', ixy: '0', ixz: '0', iyy: '0.5', iyz: '0', izz: '0.5' })
      ),
      el('collision', {}, el('geometry', {}, el('box', { size: '1 0.1 0.1' })))
    ),
    el('joint', { name: 'j1', type: 'revolute' },
      el('origin', { xyz: '0 0 1' }),
      el('parent', { link: 'base' }),
      el('child', { link: 'link1' }),
      el('axis', { xyz: '0 1 0' }),
      el('limit', { lower: '-1.5', upper: '1.5', effort: '20', velocity: '4' })
    )
  )
};
const robot = importUrdf(urdfDoc);
const mb = multibodyFromUrdf(robot);
const [f] = forwardKinematics(mb);
assert.equal(mb.links.length, 1);
assert.equal(mb.links[0].id, 'link1');
assert.deepEqual(f.position, [0.5, 0, 1]);
console.log(mb.links[0].id, JSON.stringify(f.position));
```
**Out[1]=**
```text
link1 [0.5,0,1]
```

### Scope

A floating-base URDF (`fixedBase: false`) creates a floating base with 7 position slots and 6 velocity DOFs.

**In[2]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const urdfDoc = {
  documentElement: el('robot', { name: 'arm' },
    el('link', { name: 'base' }),
    el('link', { name: 'link1' },
      el('inertial', {},
        el('origin', { xyz: '0.5 0 0' }),
        el('mass', { value: '2' }),
        el('inertia', { ixx: '0.2', ixy: '0', ixz: '0', iyy: '0.5', iyz: '0', izz: '0.5' })
      ),
      el('collision', {}, el('geometry', {}, el('box', { size: '1 0.1 0.1' })))
    ),
    el('joint', { name: 'j1', type: 'revolute' },
      el('origin', { xyz: '0 0 1' }),
      el('parent', { link: 'base' }),
      el('child', { link: 'link1' }),
      el('axis', { xyz: '0 1 0' }),
      el('limit', { lower: '-1.5', upper: '1.5', effort: '20', velocity: '4' })
    )
  )
};
const floatDoc = {
  documentElement: el('robot', { name: 'free' },
    el('link', { name: 'base' },
      el('inertial', {}, el('mass', { value: '3' }), el('inertia', { ixx: '1', ixy: '0', ixz: '0', iyy: '1', iyz: '0', izz: '1' }))
    )
  )
};
const robot = importUrdf(floatDoc, { fixedBase: false });
const mb = multibodyFromUrdf(robot);
assert.equal(mb.position.length, 7);
assert.equal(mb.velocity.length, 6);
console.log(mb.position.length, mb.velocity.length);
```
**Out[2]=**
```text
7 6
```

### Properties and Relations

Copies URDF `<limit lower upper>` bounds directly onto the reduced multibody link.

**In[3]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const urdfDoc = {
  documentElement: el('robot', { name: 'arm' },
    el('link', { name: 'base' }),
    el('link', { name: 'link1' },
      el('inertial', {},
        el('origin', { xyz: '0.5 0 0' }),
        el('mass', { value: '2' }),
        el('inertia', { ixx: '0.2', ixy: '0', ixz: '0', iyy: '0.5', iyz: '0', izz: '0.5' })
      ),
      el('collision', {}, el('geometry', {}, el('box', { size: '1 0.1 0.1' })))
    ),
    el('joint', { name: 'j1', type: 'revolute' },
      el('origin', { xyz: '0 0 1' }),
      el('parent', { link: 'base' }),
      el('child', { link: 'link1' }),
      el('axis', { xyz: '0 1 0' }),
      el('limit', { lower: '-1.5', upper: '1.5', effort: '20', velocity: '4' })
    )
  )
};
const robot = importUrdf(urdfDoc);
const mb = multibodyFromUrdf(robot);
assert.deepEqual(mb.links[0].limits, [-1.5, 1.5]);
console.log(JSON.stringify(mb.links[0].limits));
```
**Out[3]=**
```text
[-1.5,1.5]
```

### Possible Issues

URDF joints outside `hinge`/`prismatic`/`fixed` (such as `planar` or `floating`) throw `RangeError`.

**In[4]:=**
```ts
const el = (nodeName, attrs = {}, ...childNodes) => ({ nodeName, nodeType: 1, childNodes, getAttribute: (k) => attrs[k] ?? null });
const urdfDoc = {
  documentElement: el('robot', { name: 'arm' },
    el('link', { name: 'base' }),
    el('link', { name: 'link1' },
      el('inertial', {},
        el('origin', { xyz: '0.5 0 0' }),
        el('mass', { value: '2' }),
        el('inertia', { ixx: '0.2', ixy: '0', ixz: '0', iyy: '0.5', iyz: '0', izz: '0.5' })
      ),
      el('collision', {}, el('geometry', {}, el('box', { size: '1 0.1 0.1' })))
    ),
    el('joint', { name: 'j1', type: 'revolute' },
      el('origin', { xyz: '0 0 1' }),
      el('parent', { link: 'base' }),
      el('child', { link: 'link1' }),
      el('axis', { xyz: '0 1 0' }),
      el('limit', { lower: '-1.5', upper: '1.5', effort: '20', velocity: '4' })
    )
  )
};
const badDoc = {
  documentElement: el('robot', { name: 'planar-bot' },
    el('link', { name: 'base' }),
    el('link', { name: 'slider' },
      el('inertial', {}, el('mass', { value: '1' }), el('inertia', { ixx: '0.1', ixy: '0', ixz: '0', iyy: '0.1', iyz: '0', izz: '0.1' }))
    ),
    el('joint', { name: 'p', type: 'planar' }, el('parent', { link: 'base' }), el('child', { link: 'slider' }))
  )
};
const robot = importUrdf(badDoc);
let errName = '';
try { multibodyFromUrdf(robot); } catch (e) { errName = e.name; }
assert.equal(errName, 'RangeError');
console.log(errName);
```
**Out[4]=**
```text
RangeError
```

## See Also

See [`createUrdfMultibodyScene`](createUrdfMultibodyScene.md) to build a collision-ready reduced URDF scene and [`importUrdf`](../urdf/importUrdf.md).

[`createUrdfMultibodyScene`](createUrdfMultibodyScene.md) · [`importUrdf`](../urdf/importUrdf.md) · [`createMultibody`](createMultibody.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/integration.ts#L20`](https://github.com/danielsimonjr/PhysJS/blob/692fe3a3fb4c068cbb22aa6f403f54d03be84a4b/functions/src/multibody/integration.ts#L20)

<!-- END GENERATED -->
