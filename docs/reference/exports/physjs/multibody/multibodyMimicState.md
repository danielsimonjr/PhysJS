[PhysJS Reference](../../index.md) / [Multibody](index.md) / multibodyMimicState

# multibodyMimicState

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/multibody/loops.ts:288`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/loops.ts#L288)

**Usage**

```ts
multibodyMimicState(model, follower)
```

`multibodyMimicState(model, follower)` returns the signed coordinate residual, velocity residual, and last-step coupling impulse/efforts (`{ source, multiplier, offset, backlash?, error, speed, impulse, effort, sourceEffort }`) for a mimic follower link.

## Import

```ts
import { multibodyMimicState } from '@danielsimonjr/physjs';
```

## Details

- Looks up `follower` by link ID in `model.mimics` (`RangeError("unknown mimic follower <follower>")` otherwise).
- Computes `error = q_follower - multiplier * q_source - offset`, `speed = qdot_follower - multiplier * qdot_source`, and `sourceEffort = -multiplier * effort`.

### TypeScript signatures

```ts
function multibodyMimicState(m: Multibody, follower: string): { source: string; multiplier: number; offset: number; backlash?: number; error: number; speed: number; impulse: number; effort: number; sourceEffort: number; }
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { createMultibody, multibodyMimicState, stepMultibody } from '@danielsimonjr/physjs';
```

### Basic Examples

Read mimic error and coupling efforts between a driven source link and a `2x` follower link.

**In[1]:=**
```ts
const m = createMultibody({
  gravity: [0, 0, 0],
  links: [
    { id: 'a', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] },
    { id: 'b', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1], mimic: { joint: 'a', multiplier: 2, offset: 0.1 }, coordinate: 0.1 }
  ]
});
stepMultibody(m, 0.1, [5, 0]);
const st = multibodyMimicState(m, 'b');
assert.equal(st.source, 'a');
assert.equal(st.multiplier, 2);
assert.ok(Math.abs(st.error) < 1e-9);
assert.ok(Math.abs(st.sourceEffort - (-2 * st.effort)) < 1e-12);
console.log(st.source, st.multiplier, Math.abs(st.error) < 1e-9);
```
**Out[1]=**
```text
a 2 true
```

### Scope

Reports `backlash` when the mimic constraint includes a backlash half-width.

**In[2]:=**
```ts
const m = createMultibody({
  gravity: [0, 0, 0],
  links: [
    { id: 'a', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] },
    { id: 'b', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1], mimic: { joint: 'a', multiplier: 1, backlash: 0.05 } }
  ]
});
const st = multibodyMimicState(m, 'b');
assert.equal(st.backlash, 0.05);
console.log(st.backlash);
```
**Out[2]=**
```text
0.05
```

### Properties and Relations

Before stepping, `impulse`, `effort`, and `sourceEffort` are `0`.

**In[3]:=**
```ts
const m = createMultibody({
  gravity: [0, 0, 0],
  links: [
    { id: 'a', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] },
    { id: 'b', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1], mimic: { joint: 'a', multiplier: -1 } }
  ]
});
const st = multibodyMimicState(m, 'b');
assert.equal(st.effort, 0);
assert.equal(st.sourceEffort, 0);
console.log(st.effort, st.sourceEffort);
```
**Out[3]=**
```text
0 0
```

### Possible Issues

Passing a source link (not a follower) or unknown link ID throws `RangeError`.

**In[4]:=**
```ts
const m = createMultibody({
  gravity: [0, 0, 0],
  links: [
    { id: 'a', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1] },
    { id: 'b', type: 'hinge', axis: [0, 0, 1], mass: 1, inertia: [1, 1, 1], mimic: { joint: 'a', multiplier: 1 } }
  ]
});
const errs = [];
for (const id of ['a', 'missing']) {
  try { multibodyMimicState(m, id); } catch (e) { errs.push(e.name); }
}
assert.deepEqual(errs, ['RangeError', 'RangeError']);
console.log(JSON.stringify(errs));
```
**Out[4]=**
```text
["RangeError","RangeError"]
```

## See Also

See [`multibodyLoopState`](multibodyLoopState.md), [`multibodyPlanetaryState`](multibodyPlanetaryState.md), and [`multibodyFromUrdf`](multibodyFromUrdf.md).

[`multibodyLoopState`](multibodyLoopState.md) · [`multibodyPlanetaryState`](multibodyPlanetaryState.md) · [`multibodyFromUrdf`](multibodyFromUrdf.md)

## Reference

- [Public API index](../../../API.md)
- [Multibody category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/multibody/loops.ts#L288`](https://github.com/danielsimonjr/PhysJS/blob/21b4746bd1ffb53cb83a1c52deb990fd0d68cdb6/functions/src/multibody/loops.ts#L288)

<!-- END GENERATED -->
