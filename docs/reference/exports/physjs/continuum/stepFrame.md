[PhysJS Reference](../../index.md) / [Continuum](index.md) / stepFrame

# stepFrame

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** function · **Entry:** `.` · **Source:** [`functions/src/continuum/frame.ts:273`](https://github.com/danielsimonjr/PhysJS/blob/b2e319433355f49e50df10341d2b8ff78dccc329/functions/src/continuum/frame.ts#L273)

**Usage**

```ts
stepFrame(frame, dt, method)
```

Advance the displacement, velocity and reaction of a linear beam frame by one time step.

## Import

```ts
import { stepFrame } from '@danielsimonjr/physjs';
```

## Details

- Create the frame with `createFrame`. Frame nodes can have restraints and applied forces or moments.
- The default `implicit-midpoint` method samples reactions at the midpoint. `backward-euler` samples them at the end.
- Pass a positive finite time step in seconds. An unsupported integration method throws a `RangeError`.

### TypeScript signatures

```ts
function stepFrame(frame: Frame, dt: number, method?: StructureIntegrator): void
```

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { stepFrame, createFrame, frameEnergy } from '@danielsimonjr/physjs';
```

### Basic Examples

Advance a restrained beam with a tip force.

**In[1]:=**
```ts
const frame = createFrame({
  nodes: [
    { position: [0, 0, 0], fixed: [true, true, true, true, true, true] },
    { position: [1, 0, 0], load: [10, 0, 0, 0, 0, 0] },
  ],
  elements: [{
    nodes: [0, 1], up: [0, 1, 0], young: 1000, shear: 400,
    density: 1, area: 1, iy: 0.1, iz: 0.1, torsion: 0.1,
  }],
});
stepFrame(frame, 0.125);
assert.equal(frame.time, 0.125);
assert.ok(frame.displacement[6] > 0);
assert.equal(frame.displacement[0], 0);
console.log(frame.time, frame.displacement[0]);
```
**Out[1]=**
```text
0.125 0
```

### Scope

Select backward Euler for an unloaded frame.

**In[2]:=**
```ts
const frame = createFrame({
  nodes: [
    { position: [0, 0, 0], fixed: [true, true, true, true, true, true] },
    { position: [1, 0, 0] },
  ],
  elements: [{
    nodes: [0, 1], up: [0, 1, 0], young: 1000, shear: 400,
    density: 1, area: 1, iy: 0.1, iz: 0.1, torsion: 0.1,
  }],
});
stepFrame(frame, 0.25, 'backward-euler');
assert.equal(frame.time, 0.25);
assert.ok(frame.displacement.every((value) => value === 0));
console.log(frame.time);
```
**Out[2]=**
```text
0.25
```

### Properties and Relations

Check that an unloaded frame at rest still has zero kinetic and elastic energy after a step.

**In[3]:=**
```ts
const frame = createFrame({
  nodes: [
    { position: [0, 0, 0], fixed: [true, true, true, true, true, true] },
    { position: [1, 0, 0] },
  ],
  elements: [{
    nodes: [0, 1], up: [0, 1, 0], young: 1000, shear: 400,
    density: 1, area: 1, iy: 0.1, iz: 0.1, torsion: 0.1,
  }],
});
stepFrame(frame, 0.125);
const energy = frameEnergy(frame);
assert.equal(energy.kinetic, 0);
assert.equal(energy.elastic, 0);
console.log(energy.kinetic, energy.elastic);
```
**Out[3]=**
```text
0 0
```

### Possible Issues

A zero time step throws before the frame clock changes.

**In[4]:=**
```ts
const frame = createFrame({
  nodes: [
    { position: [0, 0, 0], fixed: [true, true, true, true, true, true] },
    { position: [1, 0, 0] },
  ],
  elements: [{
    nodes: [0, 1], up: [0, 1, 0], young: 1000, shear: 400,
    density: 1, area: 1, iy: 0.1, iz: 0.1, torsion: 0.1,
  }],
});
assert.throws(() => stepFrame(frame, 0), RangeError);
assert.equal(frame.time, 0);
console.log(frame.time);
```
**Out[4]=**
```text
0
```

## See Also

[`createFrame`](createFrame.md) · [`solveFrame`](solveFrame.md) · [`frameEnergy`](frameEnergy.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/frame.ts#L273`](https://github.com/danielsimonjr/PhysJS/blob/b2e319433355f49e50df10341d2b8ff78dccc329/functions/src/continuum/frame.ts#L273)

<!-- END GENERATED -->
