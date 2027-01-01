import { describe, expect, it } from 'bun:test';
import {
  quaternionFromAxisAngle,
  quaternionToRotationMatrix,
} from '@danielsimonjr/mathts-functions';
import {
  addBody,
  addCollider,
  addJoint,
  applyAngularImpulse,
  applyForce,
  applyImpulse,
  applyTorque,
  checksum,
  createWasmStepper,
  createWorld,
  effectiveMassAtPoint,
  getAngularVelocity,
  getBodyMassFrame,
  getBodyMassProperties,
  getBodyOriginPose,
  getJoint,
  getLinearVelocity,
  getPosition,
  raycast,
  removeBody,
  restore,
  setBodyType,
  setMassProperties,
  snapshot,
  step,
} from '../src/index';

/** Compute R * diag(d) * R^T as a 9-element row-major symmetric matrix. */
function rotatedTensor(q: readonly number[], d: readonly [number, number, number]): number[] {
  const R = quaternionToRotationMatrix([...q]).flat();
  const out = new Array<number>(9).fill(0);
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      let s = 0;
      for (let k = 0; k < 3; k++) s += R[3 * i + k]! * d[k]! * R[3 * j + k]!;
      out[3 * i + j] = s;
    }
  }
  return out;
}

describe('full symmetric 3x3 inertia tensors', () => {
  it('diagonalizes addBody({ inertiaTensor }) and setMassProperties 3x3 tensors and preserves world collider/joint poses', () => {
    const qPrin = quaternionFromAxisAngle([1 / Math.SQRT2, 1 / Math.SQRT2, 0], 0.7);
    const moments: [number, number, number] = [2, 5, 9];
    const I = rotatedTensor(qPrin, moments);
    const invI = rotatedTensor(qPrin, [1 / 2, 1 / 5, 1 / 9]);

    const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const authoredPos = [1, 2, 3];
    const authoredRot = quaternionFromAxisAngle([0, 0, 1], 0.4);
    const b = addBody(world, {
      type: 'dynamic',
      mass: 4,
      position: authoredPos,
      rotation: authoredRot,
      inertiaTensor: I,
    });

    // Authored origin pose matches what caller supplied; mass frame holds principal rotation.
    const origin = getBodyOriginPose(world, b);
    for (let k = 0; k < 3; k++) expect(origin.position[k]!).toBeCloseTo(authoredPos[k]!, 10);
    const rotDot =
      origin.rotation[0]! * authoredRot[0]! +
      origin.rotation[1]! * authoredRot[1]! +
      origin.rotation[2]! * authoredRot[2]! +
      origin.rotation[3]! * authoredRot[3]!;
    expect(Math.abs(rotDot)).toBeCloseTo(1, 10);

    // Verify world-space inverse inertia matches R_authored * I^-1 * R_authored^T.
    const Rauth = quaternionToRotationMatrix([...authoredRot]).flat();
    const expectedWorldInvI = new Array<number>(9).fill(0);
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        let s = 0;
        for (let a = 0; a < 3; a++)
          for (let c = 0; c < 3; c++) s += Rauth[3 * i + a]! * invI[3 * a + c]! * Rauth[3 * j + c]!;
        expectedWorldInvI[3 * i + j] = s;
      }
    }
    const props = getBodyMassProperties(world, b);
    const actualWorldInvI = props.effectiveWorldInverseInertia.flat();
    for (let i = 0; i < 9; i++) {
      expect(actualWorldInvI[i]!).toBeCloseTo(expectedWorldInvI[i]!, 10);
    }

    // Apply a world torque and check angular velocity = expectedWorldInvI * tau * dt.
    const tau = [3, -2, 5];
    const dt = 0.01;
    applyTorque(world, b, tau);
    step(world, dt);
    const w = getAngularVelocity(world, b);
    for (let i = 0; i < 3; i++) {
      const expected =
        (expectedWorldInvI[3 * i]! * tau[0]! +
          expectedWorldInvI[3 * i + 1]! * tau[1]! +
          expectedWorldInvI[3 * i + 2]! * tau[2]!) *
        dt;
      expect(w[i]!).toBeCloseTo(expected, 10);
    }

    // setMassProperties with coupled 3x3 tensor + manual centerOfMass preserves collider and joint world poses.
    const w2 = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const ground = addBody(w2, { type: 'static', position: [0, 0, 0] });
    const body = addBody(w2, { type: 'dynamic', position: [0, 0, 0], mass: 1, inertia: [1, 1, 1] });
    addCollider(w2, body, {
      shape: { type: 'sphere', radius: 0.5 },
      offset: [2, 0, 0],
      density: 1,
      contributesMass: false,
    });
    const hinge = addJoint(w2, {
      type: 'hinge',
      bodyA: ground,
      bodyB: body,
      anchorA: [0, 0, 0],
      anchorB: [0, 0, 0],
      axis: [0, 1, 0],
    });
    const hitBefore = raycast(w2, [2, 2, 0], [0, -1, 0], 5)!;
    expect(hitBefore.distance).toBeCloseTo(1.5, 10);

    setMassProperties(w2, body, 3, I, { centerOfMass: [1, 0, 0] });
    expect(getBodyMassFrame(w2, body).position).toEqual([1, 0, 0]);
    for (const x of getBodyOriginPose(w2, body).position) expect(x).toBeCloseTo(0, 12);
    expect(getPosition(w2, body)).toEqual([1, 0, 0]);
    // Collider still sits at world [2, 0, 0].
    const hitAfter = raycast(w2, [2, 2, 0], [0, -1, 0], 5)!;
    expect(hitAfter.distance).toBeCloseTo(1.5, 10);
    // Joint stays valid and produces zero drift.
    expect(getJoint(w2, hinge)).toBeDefined();
    step(w2, 1 / 60);
    expect(getPosition(w2, body)[0]!).toBeCloseTo(1, 6);
  });

  it('handles rank-2, rank-1, and rank-0 singular PSD tensors under pseudoinverse and Box3D zero policies', () => {
    const q = quaternionFromAxisAngle([0, 1, 0], Math.PI / 4);
    const R = quaternionToRotationMatrix([...q]).flat();
    // Principal axes are columns of R: e0 = [c, 0, -s], e1 = [0, 1, 0], e2 = [s, 0, c].
    const e0 = [R[0]!, R[3]!, R[6]!];
    const e2 = [R[2]!, R[5]!, R[8]!];

    // Rank-2 tensor: moments [2, 4, 0] -> null mode along e2.
    const rank2 = rotatedTensor(q, [2, 4, 0]);
    const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const b = addBody(w, { type: 'dynamic', mass: 1, inertiaTensor: rank2 });

    // Impulse along null eigendirection e2 yields zero angular velocity.
    applyAngularImpulse(w, b, e2);
    for (const x of getAngularVelocity(w, b)) expect(x).toBeCloseTo(0, 12);

    // Impulse along active eigendirection e0 (moment = 2) yields w = e0 / 2.
    applyAngularImpulse(w, b, e0);
    const wAfter = getAngularVelocity(w, b);
    for (let k = 0; k < 3; k++) expect(wAfter[k]!).toBeCloseTo(e0[k]! / 2, 10);

    // Box3D strict singular: 'zero' policy collapses entire inverse inertia to zero.
    setMassProperties(w, b, 1, rank2, { singular: 'zero' });
    const propsZero = getBodyMassProperties(w, b);
    expect(propsZero.effectiveWorldInverseInertia.flat().every((x) => x === 0)).toBe(true);

    // Rank-1 tensor: moments [3, 0, 0] -> only e0 responds.
    const rank1 = rotatedTensor(q, [3, 0, 0]);
    setMassProperties(w, b, 1, rank1);
    const propsR1 = getBodyMassProperties(w, b);
    const actualInv1 = propsR1.effectiveWorldInverseInertia.flat();
    const expectedInv1 = rotatedTensor(q, [1 / 3, 0, 0]);
    for (let i = 0; i < 9; i++) expect(actualInv1[i]!).toBeCloseTo(expectedInv1[i]!, 10);

    // Rank-0 (9 zeros) and 2D zero inertia.
    setMassProperties(w, b, 1, [0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(
      getBodyMassProperties(w, b)
        .effectiveWorldInverseInertia.flat()
        .every((x) => x === 0)
    ).toBe(true);

    const w2 = createWorld({ dims: 2, gravity: [0, 0] });
    const b2 = addBody(w2, { type: 'dynamic', mass: 2, inertia: [1] });
    setMassProperties(w2, b2, 2, [0]);
    applyAngularImpulse(w2, b2, [5]);
    expect(getAngularVelocity(w2, b2)[0]!).toBe(0);
  });
});

describe('spin-only, translate-only and immobile dynamic bodies', () => {
  it('suppresses gravity on zero-mass spin-only dynamic bodies in TS and WASM while coupling angular impulses', () => {
    for (const dims of [2, 3] as const) {
      const run = (advance: typeof step) => {
        const w = createWorld({ dims, gravity: dims === 2 ? [0, -9.81] : [0, -9.81, 0] });
        const b = addBody(w, {
          type: 'dynamic',
          position: dims === 2 ? [0, 0] : [0, 0, 0],
          inertia: dims === 2 ? [2] : [2, 2, 2],
        });
        // Also verify setMassProperties(w, b, 0, ...) works identically.
        setMassProperties(w, b, 0, dims === 2 ? [2] : [2, 2, 2]);

        // Gravity and forces at COM must not translate a spin-only body.
        applyForce(w, b, dims === 2 ? [10, 5] : [10, 5, -3]);
        for (let i = 0; i < 10; i++) advance(w, 1 / 60);
        expect(getLinearVelocity(w, b).every((x) => x === 0)).toBe(true);
        expect(getPosition(w, b).every((x) => x === 0)).toBe(true);

        // Effective mass at COM is Infinity; off-axis is finite rotational mass I / r^2 = 2 / 1 = 2.
        expect(
          effectiveMassAtPoint(
            w,
            b,
            dims === 2 ? [0, 0] : [0, 0, 0],
            dims === 2 ? [0, 1] : [0, 1, 0]
          )
        ).toBe(Infinity);
        expect(
          effectiveMassAtPoint(
            w,
            b,
            dims === 2 ? [1, 0] : [1, 0, 0],
            dims === 2 ? [0, 1] : [0, 1, 0]
          )
        ).toBeCloseTo(2, 10);

        // Off-center impulse spins the body without moving its COM.
        applyImpulse(w, b, dims === 2 ? [0, 4] : [0, 4, 0], dims === 2 ? [1, 0] : [1, 0, 0]);
        expect(getLinearVelocity(w, b).every((x) => x === 0)).toBe(true);
        expect(getAngularVelocity(w, b).at(-1)!).toBeCloseTo(2, 10);
        advance(w, 1 / 60);
        expect(getPosition(w, b).every((x) => x === 0)).toBe(true);
        return checksum(w);
      };

      const wasm = createWasmStepper();
      const wasmScalar = createWasmStepper({ simd: 'off' });
      const js = run(step);
      expect(run(wasm)).toBe(js);
      expect(run(wasmScalar)).toBe(js);
    }
  });

  it('handles translate-only, fully immobile, all integrators and snapshot round-trip without NaN', () => {
    for (const integrator of [
      'semi-implicit-euler',
      'angular-momentum',
      'gyroscopic-euler',
    ] as const) {
      const w = createWorld({ dims: 3, gravity: [0, -10, 0], integrator });
      const q = quaternionFromAxisAngle(
        [1, 2, 3].map((x) => x / Math.hypot(1, 2, 3)),
        0.5
      );
      const coupled = addBody(w, {
        type: 'dynamic',
        mass: 2,
        inertiaTensor: rotatedTensor(q, [2, 5, 8]),
        angularVelocity: [1, -0.5, 0.7],
      });
      const spinOnly = addBody(w, {
        type: 'dynamic',
        position: [3, 0, 0],
        inertiaTensor: rotatedTensor(q, [2, 4, 0]),
      });
      const translateOnly = addBody(w, {
        type: 'dynamic',
        position: [6, 0, 0],
        mass: 2,
      });
      setMassProperties(w, translateOnly, 2, [0, 0, 0]);
      const immobile = addBody(w, {
        type: 'dynamic',
        position: [9, 0, 0],
        mass: 1,
      });
      setMassProperties(w, immobile, 0, [0, 0, 0]);

      applyImpulse(w, translateOnly, [0, 0, 4], [6, 1, 0]);
      applyImpulse(w, immobile, [10, 20, 30], [9, 1, 0]);

      for (let i = 0; i < 10; i++) step(w, 1 / 60);
      const snap = snapshot(w);
      for (let i = 0; i < 10; i++) step(w, 1 / 60);
      const expected = checksum(w);

      expect(getLinearVelocity(w, spinOnly)).toEqual([0, 0, 0]);
      expect(getAngularVelocity(w, translateOnly)).toEqual([0, 0, 0]);
      expect(getLinearVelocity(w, translateOnly)[1]!).toBeLessThan(-1);
      expect(getLinearVelocity(w, immobile)).toEqual([0, 0, 0]);
      expect(getAngularVelocity(w, immobile)).toEqual([0, 0, 0]);
      expect(getAngularVelocity(w, coupled).every(Number.isFinite)).toBe(true);

      // Restoring finite mass re-enables gravity with original gravityScale = 1.
      setMassProperties(w, immobile, 2, [1, 1, 1]);
      step(w, 0.1);
      expect(getLinearVelocity(w, immobile)[1]!).toBeCloseTo(-1, 6);

      // Snapshot round-trip replays identically.
      const copy = createWorld({ dims: 3, gravity: [0, -10, 0], integrator });
      restore(copy, snap);
      for (let i = 0; i < 10; i++) step(copy, 1 / 60);
      expect(checksum(copy)).toBe(expected);
    }
  });

  it('rejects invalid inertia tensors and options atomically without mutating world state', () => {
    const w3 = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const b = addBody(w3, { type: 'dynamic', mass: 2, inertia: [1, 2, 3] });
    const s = addBody(w3, { type: 'static' });
    const before = checksum(w3);

    // Indefinite matrix (eigenvalues 3, -1, 0)
    expect(() => setMassProperties(w3, b, 2, [1, 2, 0, 2, 1, 0, 0, 0, 0])).toThrow(RangeError);
    // Asymmetric matrix
    expect(() => setMassProperties(w3, b, 2, [2, 1, 0, -1, 2, 0, 0, 0, 2])).toThrow(RangeError);
    // Non-finite entry inside 3x3 tensor
    expect(() => setMassProperties(w3, b, 2, [2, 0, 0, 0, Infinity, 0, 0, 0, 2])).toThrow(
      RangeError
    );
    // Negative mass / negative diagonal inertia
    expect(() => setMassProperties(w3, b, -1, [1, 1, 1])).toThrow(RangeError);
    expect(() => setMassProperties(w3, b, 1, [1, -1, 1])).toThrow(RangeError);
    // Static body rejected
    expect(() => setMassProperties(w3, s, 1, [1, 1, 1])).toThrow(RangeError);
    // Both inertia and inertiaTensor in addBody rejected
    expect(() =>
      addBody(w3, {
        type: 'dynamic',
        mass: 1,
        inertia: [1, 1, 1],
        inertiaTensor: [1, 0, 0, 0, 1, 0, 0, 0, 1],
      })
    ).toThrow(RangeError);
    // Unknown option key rejected
    expect(() => setMassProperties(w3, b, 1, [1, 1, 1], { bad: 1 } as never)).toThrow();
    expect(checksum(w3)).toBe(before);

    // 9-element tensor rejected in 2D
    const w2 = createWorld({ dims: 2, gravity: [0, 0] });
    const b2 = addBody(w2, { type: 'dynamic', mass: 1, inertia: [1] });
    expect(() => setMassProperties(w2, b2, 1, [1, 0, 0, 0, 1, 0, 0, 0, 1])).toThrow(TypeError);
    expect(() =>
      addBody(w2, { type: 'dynamic', mass: 1, inertiaTensor: [1, 0, 0, 0, 1, 0, 0, 0, 1] })
    ).toThrow(RangeError);
  });

  it('preserves rawInertiaTensor readback for singular and 3x3 tensors across snapshots and clears on rebuild', () => {
    const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
    // Rank-1 singular 3x3 tensor with singular: 'zero' (Box3D b3InvertT rule) collapses solver
    // inverse inertia to zero while preserving exact rawInertiaTensor readback.
    const rank1 = [1, 1, 0, 1, 1, 0, 0, 0, 0];
    const b1 = addBody(w, { type: 'dynamic', mass: 2, inertia: [1, 1, 1] });
    // Ordinary positive diagonal body has no rawInertiaTensor overhead.
    expect(getBodyMassProperties(w, b1).rawInertiaTensor).toBeUndefined();
    expect(w.bodies.rawInertia).toBeUndefined();

    setMassProperties(w, b1, 2, rank1, { singular: 'zero' });
    const p1 = getBodyMassProperties(w, b1);
    expect(p1.effectiveWorldInverseInertia).toEqual([
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ]);
    expect(p1.rawInertiaTensor).toEqual([
      [1, 1, 0],
      [1, 1, 0],
      [0, 0, 0],
    ]);

    // Singular diagonal [0, 3, 0] with singular: 'zero' also preserves exact raw diagonal entries.
    const b2 = addBody(w, { type: 'dynamic', mass: 2, inertia: [1, 1, 1] });
    setMassProperties(w, b2, 2, [0, 3, 0], { singular: 'zero' });
    expect(getBodyMassProperties(w, b2).rawInertiaTensor).toEqual([
      [0, 0, 0],
      [0, 3, 0],
      [0, 0, 0],
    ]);

    // addBody({ inertiaTensor }) stores rawInertiaTensor and survives snapshot / restore + WASM.
    const q = quaternionFromAxisAngle([0, 1, 0], 0.5);
    const full = rotatedTensor(q, [2, 4, 6]);
    const b3 = addBody(w, { type: 'dynamic', mass: 3, inertiaTensor: full });
    const raw3 = getBodyMassProperties(w, b3).rawInertiaTensor!.flat();
    for (let i = 0; i < 9; i++) expect(raw3[i]!).toBeCloseTo(full[i]!, 12);

    const saved = snapshot(w);
    const clone = createWorld({ dims: 3, gravity: [0, 0, 0] });
    restore(clone, saved);
    expect(checksum(clone)).toBe(checksum(w));
    expect(getBodyMassProperties(clone, b1).rawInertiaTensor).toEqual([
      [1, 1, 0],
      [1, 1, 0],
      [0, 0, 0],
    ]);
    const wasm = createWasmStepper();
    step(w, 0.01);
    wasm(clone, 0.01);
    expect(checksum(clone)).toBe(checksum(w));

    // Rebuilding mass from a mass-bearing collider clears rawInertiaTensor.
    addCollider(w, b1, { shape: { type: 'sphere', radius: 0.5 }, density: 1 });
    expect(getBodyMassProperties(w, b1).rawInertiaTensor).toBeUndefined();

    // setBodyType and removeBody clear rawInertia cleanly.
    setBodyType(w, b2, 'static');
    expect(getBodyMassProperties(w, b2).rawInertiaTensor).toBeUndefined();
    removeBody(w, b3);
    expect(w.bodies.rawInertia).toBeUndefined();
  });

  it('returns singular principal moments in body coordinates when the mass frame is turned', () => {
    const readback = (singular: 'pseudoinverse' | 'zero') => {
      const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
      const b = addBody(w, {
        type: 'dynamic',
        mass: 2,
        rotation: quaternionFromAxisAngle([0, 0, 1], 0.4),
        inertiaTensor: rotatedTensor(quaternionFromAxisAngle([0, 1, 0], 0.5), [2, 4, 6]),
      });
      setMassProperties(w, b, 2, [0, 3, 5], { singular });
      return { w, b, p: getBodyMassProperties(w, b) };
    };
    const { w, b, p } = readback('pseudoinverse');
    const raw = p.rawInertiaTensor!;
    // The authored tensor turned to world axes is the pseudoinverse of the measured response.
    const R = quaternionToRotationMatrix([...getBodyOriginPose(w, b).rotation]);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        let world = 0;
        for (let k = 0; k < 3; k++)
          for (let l = 0; l < 3; l++) world += R[i]![k]! * raw[k]![l]! * R[j]![l]!;
        expect(world).toBeCloseTo(p.effectiveAngularInertia[i]![j]!, 12);
        expect(raw[i]![j]).toBe(raw[j]![i]!);
      }
    expect(Math.abs(raw[0]![2]!)).toBeGreaterThan(0.1);
    // The zero policy drops the response and keeps the same authored tensor.
    expect(readback('zero').p.rawInertiaTensor).toEqual(raw);
    // The body-frame tensor is valid input for the same function.
    setMassProperties(w, b, 2, raw.flat());
    const again = getBodyMassProperties(w, b);
    for (let i = 0; i < 9; i++) {
      expect(again.rawInertiaTensor!.flat()[i]!).toBeCloseTo(raw.flat()[i]!, 12);
      expect(again.effectiveWorldInverseInertia.flat()[i]!).toBeCloseTo(
        p.effectiveWorldInverseInertia.flat()[i]!,
        12
      );
    }
  });

  it('omits the raw tensor for an infinite moment about a turned principal axis', () => {
    const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const plain = addBody(w, { type: 'dynamic', mass: 2, inertia: [1, 1, 1] });
    setMassProperties(w, plain, 2, [Infinity, 3, 5]);
    expect(getBodyMassProperties(w, plain).rawInertiaTensor).toEqual([
      [Infinity, 0, 0],
      [0, 3, 0],
      [0, 0, 5],
    ]);
    const turned = addBody(w, {
      type: 'dynamic',
      mass: 2,
      inertiaTensor: rotatedTensor(quaternionFromAxisAngle([0, 1, 0], 0.5), [2, 4, 6]),
    });
    expect(getBodyMassProperties(w, turned).rawInertiaTensor).toBeDefined();
    setMassProperties(w, turned, 2, [Infinity, 3, 5]);
    const p = getBodyMassProperties(w, turned);
    expect('rawInertiaTensor' in p).toBe(false);
    expect(p.principalInertia).toEqual([Infinity, 3, 5]);
  });
});
