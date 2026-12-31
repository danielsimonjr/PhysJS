[PhysJS Reference](../../index.md) / [World](index.md) / setMassProperties

# setMassProperties

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/world/mobility.ts:164`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mobility.ts#L164)

**Usage**

```ts
setMassProperties(world, body, mass, inertia)
```

`setMassProperties(world, body, mass, inertia)` writes an explicit mass in kg and principal inertia in kg m^2 onto a dynamic body, overriding collider-derived values until the next mass-bearing collider edit, and then refreshes the reciprocal columns, clears the body's contact impulses and wakes it.

## Import

```ts
import { setMassProperties } from '@danielsimonjr/physjs';
```

## Details

- The `mass` column receives `mass` (kg) and the `inertia` column receives the principal moments about the body-frame axes (kg m^2). `refreshDerived` recomputes `inverseMass` and `inverseInertia` as their reciprocals, so every later impulse, contact and response read uses the new values.
- `mass` must be a finite number > 0: zero, a negative value, NaN and `Infinity` all throw `RangeError: mass must be a finite number > 0; got <value>`. A non-number throws `TypeError: mass must be a number; got <type>`.
- `inertia` is an array-like (`number[]` or `Float64Array`) of three moments Ix, Iy, Iz in 3D, each > 0 (Infinity allowed, which locks that rotation axis by a zero reciprocal); component errors report `inertia[k]`. In a 2D world it is one scalar moment about +z, lifted to `[Infinity, Infinity, I]` so the out-of-plane axes stay locked, and component errors likewise report `inertia[0]`. A shape error throws `TypeError: inertia must be an array of 3 numbers` in 3D (a single number in 2D).
- Only dynamic bodies accept the call: a `static`, `kinematic-position` or `kinematic-velocity` body throws `RangeError: expected dynamic body`. The handle is resolved through `requireSlot` before the type check, so a removed or foreign handle throws `RangeError: body handle <n> is stale or not from this world`. Validation runs before any column is written, so a rejected call leaves the body unchanged.
- The override is durable but not permanent: it survives steps and reads, and a later mass-bearing collider edit recomputes mass and inertia from the colliders (a further `setDensity` or `addCollider` on the body), reverting to collider-derived values. Switching type away from `dynamic` restores an infinite mass; switching back with `setBodyType` re-derives mass from the current colliders.
- The call wakes a sleeping body (resetting its sleep timer and emitting a `wake` event) and clears the body's contact impulses, so cached responses computed against the old mass are not reused.
- Inertia components are read in the body frame: the body's `rotation` carries the principal moments into the world response tensors reported by `getBodyMassProperties` and used by `applyImpulse` and `effectiveMassAtPoint`. The same columns can be seeded at creation through the `addBody` descriptor's `mass` and `inertia` fields or a collider's `density`; this call is the runtime way to change them.

### TypeScript signatures

```ts
function setMassProperties(world: World, body: BodyHandle, mass: number, inertia: NumericInput): void
```

## Examples

Additional imports for these examples

```ts
import { addBody, addCollider, applyImpulse, createWorld, effectiveMassAtPoint, getAngularVelocity, getBodyMassProperties, getLinearVelocity, getMass, setDensity, setMassProperties } from '@danielsimonjr/physjs';
```

### Basic Examples

Replace explicit mass and inertia on a dynamic body and read back the written values and their reciprocals. Arrays round to 1e-6.

**In[1]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1, inertia: [2] });
setMassProperties(world, body, 5, [0.5]);
const r = (a) => a.map((x) => Number(x.toFixed(6)));
const p = getBodyMassProperties(world, body);
console.log(JSON.stringify({
  mass: p.mass,
  inverseMass: r([p.inverseMass])[0],
  linear: r(p.effectiveInverseMass),
  principal: r(p.principalInertia),
  inversePrincipal: r(p.inversePrincipalInertia),
  angular: p.effectiveAngularInertia.map(r),
}));
```
**Out[1]=**
```text
{"mass":5,"inverseMass":0.2,"linear":[0.2,0.2],"principal":[0.5],"inversePrincipal":[2],"angular":[[0.5]]}
```

The written inertia scales the angular response: the same impulse at an arm of 1 m carries the moment r x J = -2 N m s about the centre, so the body moved to 4 kg m^2 spins at half the rate. Arrays round to 1e-6.

**In[2]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const a = addBody(world, { type: 'dynamic', mass: 1, inertia: [2] });
const b = addBody(world, { type: 'dynamic', mass: 1, inertia: [2] });
setMassProperties(world, b, 1, [4]);
applyImpulse(world, a, [2, 0], [0, 1]);
applyImpulse(world, b, [2, 0], [0, 1]);
const r = (a) => a.map((x) => Number(x.toFixed(6)));
console.log(JSON.stringify({
  a: { omega: r(getAngularVelocity(world, a)), v: r(getLinearVelocity(world, a)) },
  b: { omega: r(getAngularVelocity(world, b)), v: r(getLinearVelocity(world, b)) },
}));
```
**Out[2]=**
```text
{"a":{"omega":[-1],"v":[2,0]},"b":{"omega":[-0.5],"v":[2,0]}}
```

### Scope

In a 2D world the inertia is one moment about +z. A push through the centre meets the mass alone; a push along y through a point offset 2 m along x carries the moment arm r x d = 2, so it meets mass 1 plus an effective 2/(2^2) from rotation and reads 1/3. Arrays round to 1e-6.

**In[3]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setMassProperties(world, body, 1, [2]);
const r = (x) => Number(x.toFixed(6));
console.log(JSON.stringify({
  atCentre: r(effectiveMassAtPoint(world, body, [0, 0], [1, 0])),
  offsetAlongX: r(effectiveMassAtPoint(world, body, [2, 0], [1, 0])),
  offsetAlongY: r(effectiveMassAtPoint(world, body, [2, 0], [0, 1])),
}));
```
**Out[3]=**
```text
{"atCentre":1,"offsetAlongX":1,"offsetAlongY":0.333333}
```

In a 3D world the inertia is three principal moments, and an infinite component locks that axis: [1, 2, Infinity] leaves no z response. A later call replaces all three at once. Arrays round to 1e-6.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
setMassProperties(world, body, 1, [1, 2, Infinity]);
const r = (a) => a.map((x) => Number(x.toFixed(6)));
const p1 = getBodyMassProperties(world, body);
console.log('[' + p1.principalInertia.join(',') + ']');
console.log(JSON.stringify(p1.effectiveAngularInertia.map(r)));
setMassProperties(world, body, 2, [3, 4, 5]);
const p2 = getBodyMassProperties(world, body);
console.log(JSON.stringify({ principal: p2.principalInertia, inverseMass: r(p2.effectiveInverseMass), angular: p2.effectiveAngularInertia.map(r) }));
```
**Out[4]=**
```text
[1,2,Infinity]
[[1,0,0],[0,2,0],[0,0,0]]
{"principal":[3,4,5],"inverseMass":[0.5,0.5,0.5],"angular":[[3,0,0],[0,4,0],[0,0,5]]}
```

### Properties and Relations

The override outlives reads and steps but not a mass-bearing collider edit: a density-1 unit circle derives mass pi (moment pi/2), the call overrides it, and the next `setDensity` recomputes from the collider again. Values show 9 decimals.

**In[5]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
const body = addBody(world, { type: 'dynamic' });
const collider = addCollider(world, body, { density: 1, shape: { type: 'circle', radius: 1 } });
const m9 = (x) => Number(x.toFixed(9));
const read = () => {
  const p = getBodyMassProperties(world, body);
  return { mass: m9(getMass(world, body)), moment: m9(p.principalInertia[0]) };
};
const derived = read();
setMassProperties(world, body, 2, [1]);
const override = read();
setDensity(world, collider, 2);
const recomputed = read();
console.log(JSON.stringify({ derived, override, recomputed }));
```
**Out[5]=**
```text
{"derived":{"mass":3.141592654,"moment":1.570796327},"override":{"mass":2,"moment":1},"recomputed":{"mass":6.283185307,"moment":3.141592654}}
```

A dynamic body without a descriptor mass or a collider keeps the default infinite mass and ignores impulses; one call makes it a normal mass-2, inertia-4 body that the same impulse now moves.

**In[6]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic' });
console.log(String(getMass(world, body)));
applyImpulse(world, body, [1, 0, 0]);
console.log(JSON.stringify(getLinearVelocity(world, body)));
setMassProperties(world, body, 2, [4, 4, 4]);
console.log(String(getMass(world, body)));
applyImpulse(world, body, [1, 0, 0]);
console.log(JSON.stringify(getLinearVelocity(world, body)));
```
**Out[6]=**
```text
Infinity
[0,0,0]
2
[0.5,0,0]
```

### Possible Issues

Only dynamic bodies have writable mass columns: static and kinematic bodies throw instead.

**In[7]:=**
```ts
const world = createWorld({ dims: 2, gravity: [0, 0] });
for (const type of ['static', 'kinematic-position', 'kinematic-velocity']) {
  const body = addBody(world, { type });
  try {
    setMassProperties(world, body, 1, [1]);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
}
```
**Out[7]=**
```text
RangeError: expected dynamic body
RangeError: expected dynamic body
RangeError: expected dynamic body
```

Value checks report the first offending argument in a `RangeError` — in a 2D world a bad scalar moment reports as `inertia[0]` — a shape error is a `TypeError`, and both run before any write, so the checked mass is unchanged after the failed calls.

**In[8]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'dynamic', mass: 1 });
const fail = (w, b, mass, inertia) => {
  try {
    setMassProperties(w, b, mass, inertia);
  } catch (e) {
    console.log(e.name + ': ' + e.message);
  }
};
fail(world, body, 0, [1, 1, 1]);
fail(world, body, NaN, [1, 1, 1]);
fail(world, body, 1, [1, 2]);
fail(world, body, 1, [1, 2, -1]);
console.log(String(getMass(world, body)));
const planar = createWorld({ dims: 2, gravity: [0, 0] });
const flat = addBody(planar, { type: 'dynamic' });
fail(planar, flat, 1, [-1]);
fail(planar, flat, '2', [1]);
```
**Out[8]=**
```text
RangeError: mass must be a finite number > 0; got 0
RangeError: mass must be a finite number > 0; got NaN
TypeError: inertia must be an array of 3 numbers; got [1,2]
RangeError: inertia[2] must be a number > 0 (Infinity allowed); got -1
1
RangeError: inertia[0] must be a number > 0 (Infinity allowed); got -1
TypeError: mass must be a number; got string
```

## See Also

See [`getBodyMassProperties`](getBodyMassProperties.md) to read back the mass frame, [`getMass`](getMass.md) for the mass alone, [`effectiveMassAtPoint`](effectiveMassAtPoint.md) for the response an impulse sees at a point, [`setDensity`](setDensity.md) for the collider edit that recomputes the override, [`setBodyType`](setBodyType.md) for the type changes that re-derive or discard mass, and [`addBody`](addBody.md) for the descriptor fields that seed the same columns.

[`getBodyMassProperties`](../dynamics/getBodyMassProperties.md) · [`getMass`](getMass.md) · [`effectiveMassAtPoint`](../dynamics/effectiveMassAtPoint.md) · [`setDensity`](setDensity.md) · [`setBodyType`](setBodyType.md) · [`addBody`](addBody.md)

## Reference

- [Public API index](../../../API.md)
- [World category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/world/mobility.ts#L164`](https://github.com/danielsimonjr/PhysJS/blob/567d7ae82127c2af9a483d49f5a3f315cb87b323/functions/src/world/mobility.ts#L164)

<!-- END GENERATED -->
