[PhysJS Reference](../../index.md) / [Continuum](index.md) / AncfShellImpactError

# AncfShellImpactError

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** class · **Entry:** `.` · **Source:** [`functions/src/continuum/ancf-shell-impact.ts:85`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/ancf-shell-impact.ts#L85)

**Usage**

```ts
new AncfShellImpactError(reason, accepted, rejected, elapsed, cause?)
```

`new AncfShellImpactError(reason, accepted, rejected, elapsed, cause?)` is the error that `stepAdaptiveCoupledAncfShell` throws when it cannot divide a shell impact into steps that succeed.

## Import

```ts
import { AncfShellImpactError } from '@danielsimonjr/physjs';
```

## Details

- The class extends `RangeError`. Its `name` is `"AncfShellImpactError"`.
- `reason` is `"minimum-step"` when a step at the smallest size still fails, `"attempt-limit"` when `maxAttempts` is used up, and `"no-progress"` when the time cannot advance.
- The world and the shell keep their state from before the call. The results are written only after the full interval succeeds.
- `cause` is the error of the last trial step, when that step failed in a solver or in a contact sweep. If not, it is `undefined`.
- The message has the reason and the numbers of accepted and rejected steps.

### TypeScript signatures

```ts
class AncfShellImpactError
new AncfShellImpactError(reason: "minimum-step" | "attempt-limit" | "no-progress", accepted: number, rejected: number, elapsed: number, cause?: unknown): AncfShellImpactError
```

## Public Members

<a id="member-reason"></a>
- `readonly reason: "minimum-step" | "attempt-limit" | "no-progress"` — `"minimum-step"`, `"attempt-limit"` or `"no-progress"`.
<a id="member-accepted"></a>
- `readonly accepted: number` — Number of steps that succeeded before the error. Their results are discarded.
<a id="member-rejected"></a>
- `readonly rejected: number` — Number of steps that were tried and rejected.
<a id="member-elapsed"></a>
- `readonly elapsed: number` — Time in seconds that the accepted steps covered.
<a id="member-name"></a>
- `name: string` — `"AncfShellImpactError"`.
<a id="member-message"></a>
- `message: string` — *Unverified: no doc comment*
<a id="member-stack"></a>
- `stack?: string` — *Unverified: no doc comment*
<a id="member-cause"></a>
- `cause?: unknown` — *Unverified: no doc comment*

## Examples

Additional imports for these examples

```ts
import assert from 'node:assert/strict';
import { addBody, AncfShellImpactError, createAncfShellCoupling, createSparseAncfShell, createWorld, getPosition, stepAdaptiveCoupledAncfShell } from '@danielsimonjr/physjs';
```

### Basic Examples

Make the error and read its fields.

**In[1]:=**
```ts
const error = new AncfShellImpactError('minimum-step', 4, 2, 0.005);
const { name, message, elapsed } = error;
assert.equal(name, 'AncfShellImpactError');
assert.equal(message, 'ANCF impact subdivision failed (minimum-step) after 4 accepted and 2 rejected steps');
assert.equal(elapsed, 0.005);
console.log(message, '|', elapsed);
```
**Out[1]=**
```text
ANCF impact subdivision failed (minimum-step) after 4 accepted and 2 rejected steps | 0.005
```

### Scope

Catch the error of a ball that moves toward a shell. Only 3 attempts of 0.001 s are allowed, so the solver covers 0.003 s of the interval.

**In[2]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { sleeping: false } });
const corners = [[0, 0], [1, 0], [1, 1], [0, 1]];
const shell = createSparseAncfShell({
  nodes: corners.map(([x, y]) => ({
    position: [x - 0.32, y - 0.35, 0],
    gradientX: [1, 0, 0],
    gradientY: [0, 1, 0],
    gradientZ: [0, 0, 1],
    fixed: Array(12).fill(true),
  })),
  elements: [{
    nodes: [0, 1, 2, 3],
    lengthX: 1,
    lengthY: 1,
    formulation: 'chrono-10',
    layers: [{ thickness: 0.05, density: 1000, young: 6e6, poisson: 0.2 }],
  }],
  sphereContact: { surface: 'triangles', normalStiffness: 62500, spheres: [{ center: [0, 0, 0.08], radius: 0.025, patches: 'connected' }] },
});
const ball = addBody(world, { type: 'dynamic', mass: 0.25, inertia: [6.25e-5, 6.25e-5, 6.25e-5], position: [0, 0, 0.08], linearVelocity: [0, 0, -6] });
const coupling = createAncfShellCoupling(world, shell, [{ body: ball, sphere: 0 }]);
let caught;
try {
  stepAdaptiveCoupledAncfShell(coupling, 0.026, { maxStep: 0.001, maxAttempts: 3 });
} catch (error) {
  caught = error;
}
assert.ok(caught instanceof AncfShellImpactError);
assert.equal(caught.reason, 'attempt-limit');
assert.equal(caught.accepted, 3);
assert.ok(Math.abs(caught.elapsed - 0.003) < 1e-12);
console.log(caught.reason, caught.accepted, caught.elapsed.toFixed(6));
```
**Out[2]=**
```text
attempt-limit 3 0.003000
```

### Properties and Relations

The ball and the time do not change after the error. The height stays 0.08 m and the time stays 0 s.

**In[3]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { sleeping: false } });
const corners = [[0, 0], [1, 0], [1, 1], [0, 1]];
const shell = createSparseAncfShell({
  nodes: corners.map(([x, y]) => ({
    position: [x - 0.32, y - 0.35, 0],
    gradientX: [1, 0, 0],
    gradientY: [0, 1, 0],
    gradientZ: [0, 0, 1],
    fixed: Array(12).fill(true),
  })),
  elements: [{
    nodes: [0, 1, 2, 3],
    lengthX: 1,
    lengthY: 1,
    formulation: 'chrono-10',
    layers: [{ thickness: 0.05, density: 1000, young: 6e6, poisson: 0.2 }],
  }],
  sphereContact: { surface: 'triangles', normalStiffness: 62500, spheres: [{ center: [0, 0, 0.08], radius: 0.025, patches: 'connected' }] },
});
const ball = addBody(world, { type: 'dynamic', mass: 0.25, inertia: [6.25e-5, 6.25e-5, 6.25e-5], position: [0, 0, 0.08], linearVelocity: [0, 0, -6] });
const coupling = createAncfShellCoupling(world, shell, [{ body: ball, sphere: 0 }]);
let threw = false;
try {
  stepAdaptiveCoupledAncfShell(coupling, 0.026, { maxStep: 0.001, maxAttempts: 3 });
} catch (error) {
  threw = error instanceof AncfShellImpactError;
}
const state = [getPosition(world, ball)[2], world.time, shell.time];
assert.equal(threw, true);
assert.deepEqual(state, [0.08, 0, 0]);
console.log(threw, state);
```
**Out[3]=**
```text
true [0.08,0,0]
```

### Possible Issues

Step limits that are out of range throw a plain `RangeError`, not this class. Here `minStep` is greater than the interval.

**In[4]:=**
```ts
const world = createWorld({ dims: 3, gravity: [0, 0, 0], solver: { sleeping: false } });
const corners = [[0, 0], [1, 0], [1, 1], [0, 1]];
const shell = createSparseAncfShell({
  nodes: corners.map(([x, y]) => ({
    position: [x - 0.32, y - 0.35, 0],
    gradientX: [1, 0, 0],
    gradientY: [0, 1, 0],
    gradientZ: [0, 0, 1],
    fixed: Array(12).fill(true),
  })),
  elements: [{
    nodes: [0, 1, 2, 3],
    lengthX: 1,
    lengthY: 1,
    formulation: 'chrono-10',
    layers: [{ thickness: 0.05, density: 1000, young: 6e6, poisson: 0.2 }],
  }],
  sphereContact: { surface: 'triangles', normalStiffness: 62500, spheres: [{ center: [0, 0, 0.08], radius: 0.025, patches: 'connected' }] },
});
const ball = addBody(world, { type: 'dynamic', mass: 0.25, inertia: [6.25e-5, 6.25e-5, 6.25e-5], position: [0, 0, 0.08], linearVelocity: [0, 0, -6] });
const coupling = createAncfShellCoupling(world, shell, [{ body: ball, sphere: 0 }]);
let caught;
try {
  stepAdaptiveCoupledAncfShell(coupling, 0.026, { minStep: 1 });
} catch (error) {
  caught = error;
}
const checks = [caught instanceof RangeError, caught instanceof AncfShellImpactError];
assert.deepEqual(checks, [true, false]);
console.log(checks, caught.message);
```
**Out[4]=**
```text
[true,false] Invalid ANCF shell impact step limits
```

## See Also

See [`stepAdaptiveCoupledAncfShell`](stepAdaptiveCoupledAncfShell.md), which throws this error, [`createAncfShellCoupling`](createAncfShellCoupling.md), and [`AdaptiveStepError`](AdaptiveStepError.md) for continuum models without impacts.

[`stepAdaptiveCoupledAncfShell`](stepAdaptiveCoupledAncfShell.md) · [`createAncfShellCoupling`](createAncfShellCoupling.md) · [`AdaptiveStepError`](AdaptiveStepError.md)

## Reference

- [Public API index](../../../API.md)
- [Continuum category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/continuum/ancf-shell-impact.ts#L85`](https://github.com/danielsimonjr/PhysJS/blob/c82360939ccc057d608c590cf6a34f8a83fc6545/functions/src/continuum/ancf-shell-impact.ts#L85)

<!-- END GENERATED -->
