---
'@danielsimonjr/physjs-core': minor
'@danielsimonjr/physjs': minor
---

Add live support for full symmetric positive-semidefinite 3x3 inertia tensors (`BodyDescriptor.inertiaTensor` and 9-element `setMassProperties`), rank-deficient/singular inertia (`singular: 'pseudoinverse' | 'zero'`), manual `centerOfMass` reframing, and zero-mass spin-only dynamic bodies with gravity gated on `inverseMass === 0` in both TS and WASM steppers.
