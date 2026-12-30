// A short adjustable diagonal spring damps a clamped cable between mesh nodes.
import {
  createSparseAncfCable,
  ancfCableSpringForces,
  stepSparseAncfCable,
  type AncfCableSpring,
} from '@danielsimonjr/physjs';
const strut: AncfCableSpring = {
  a: { element: 0, parameter: 0.72 },
  b: { position: [0.84, 0.2, 0] },
  stiffness: 180,
  restLength: 0.21,
  damping: 3,
};
const cable = createSparseAncfCable({
  nodes: [
    { position: [0, 0, 0], slope: [1, 0, 0], fixed: [true, true, true, true, true, true] },
    { position: [1, 0, 0], slope: [1, 0, 0] },
  ],
  elements: [{ nodes: [0, 1], young: 1e5, density: 500, area: 0.01, inertia: 0.0001 }],
  springs: [strut],
});
for (let i = 0; i <= 20; i++) {
  if (i % 5 === 0) {
    const { tension, forceOnB, dampingPower } = ancfCableSpringForces(cable)[0]!;
    console.log({ seconds: cable.time, tension, loadOnAnchor: forceOnB, dampingPower });
  }
  if (i < 20) stepSparseAncfCable(cable, 0.002);
}
