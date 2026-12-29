import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  addSoftBody,
  applyForce,
  attachSoftParticle,
  bodyCount,
  checksum,
  createWorld,
  cutSoftBody,
  detachSoftParticle,
  getAngularVelocity,
  getJoint,
  getLinearVelocity,
  getMass,
  getPosition,
  removeBody,
  removeSoftBody,
  resetSoftPlasticity,
  setLinearVelocity,
  setPosition,
  setSoftEdgeHertz,
  setSoftMaterial,
  setSoftPinned,
  setSoftTarget,
  setSoftVolumeFactor,
  softCloth,
  softDisk,
  softGrid,
  softPieces,
  softRope,
  softState,
  stepSoftBodies,
  tearSoftEdges,
  type SoftBody,
} from '../src/index';

const dt = 1 / 120;

function run(s: SoftBody, count: number, iterations = 1) {
  for (let i = 0; i < count; i++) stepSoftBodies(s.world, [s], dt, { iterations });
  return softState(s);
}

// Reference captures from Rapier 0.21.0, setup and measured differences in SOFT_BODIES.md.
for (const dims of [2, 3] as const) {
  const v = (x: number, y: number, z = 0) => [x, y, z].slice(0, dims);
  const scene = (g = 0) => createWorld({ dims, gravity: v(0, g) });
  const hanging = () => ({
    ...softRope(v(0, 1), v(0, 0), 2),
    particleRadius: 0,
    pinned: [0],
    material: { edgeHertz: 5 },
  });
  describe(dims + 'D soft lattice', () => {
    it('matches the implicit spring recurrence, native trajectory and static extension', () => {
      const world = scene(-10);
      const s = addSoftBody(world, hanging());
      const theta = 2 * Math.PI * 5 * dt;
      const first = run(s, 1);
      expect(first.velocities[1]![1]!).toBeCloseTo((-10 * dt) / (1 + theta) ** 2, 13);
      expect(first.positions[1]![1]!).toBeCloseTo(-0.0004361711035016924, 10);
      expect(s.edges[0]!.impulse).toBeCloseTo(0.03099280595779419, 8);
      expect(run(s, 9).positions[1]![1]!).toBeCloseTo(-0.007086911238729954, 7);
      const end = run(s, 110);
      expect(end.positions[1]![1]!).toBeCloseTo(-0.010132133960723877, 7);
      expect(end.positions[1]![1]!).toBeCloseTo(-10 / (2 * Math.PI * 5) ** 2, 11);
      expect(end.positions[0]).toEqual(v(0, 1));
      expect(world.steps).toBe(120);
    });

    it('drives a kinematic target for exactly one step and restores the authored mass', () => {
      const world = scene();
      const s = addSoftBody(world, { ...hanging(), masses: [3, 1] });
      setSoftTarget(s, 0, v(0, 1.01));
      expect(run(s, 1).positions[1]![1]!).toBeCloseTo(0.0037191330920904875, 8);
      const next = run(s, 9);
      expect(next.positions[0]).toEqual(v(0, 1.01));
      expect(next.positions[1]![1]!).toBeCloseTo(0.011050566099584103, 7);
      expect(next.mass).toBe(4);
      setSoftPinned(s, 0, false);
      expect(getMass(world, s.particles[0]!)).toBe(3);
      expect(() => setSoftTarget(s, 0, v(0, 2))).toThrow();
      setSoftPinned(s, 1, true);
      expect(getLinearVelocity(world, s.particles[1]!)).toEqual(v(0, 0));
    });

    it('reproduces the native swinging rope with structural and bend constraints', () => {
      const s = addSoftBody(scene(-10), {
        ...softRope(v(0, 1), v(2, 1), 5),
        particleRadius: 0,
        pinned: [0],
      });
      expect(s.edges.map((e) => e.bend)).toEqual([false, false, false, false, true, true, true]);
      const end = run(s, 60);
      expect(end.positions[4]![0]!).toBeCloseTo(1.3998992443084717, 6);
      expect(end.positions[4]![1]!).toBeCloseTo(-0.29141542315483093, 6);
      expect(end.velocities[4]![1]!).toBeCloseTo(-5.298496723175049, 5);
      expect(s.edges[0]!.impulse).toBeCloseTo(0.33670157194137573, 5);
    });

    it('preserves the native pinned grid measure with a conforming simplex mesh', () => {
      const s = addSoftBody(scene(-10), {
        ...softGrid(v(0, 0), v(0.5, 0.5, 0.5), v(2, 2, 2)),
        particleRadius: 0,
        pinned: dims === 2 ? [1, 3] : [2, 3, 6, 7],
      });
      expect(s.cells.length).toBe(dims === 2 ? 2 : 5);
      expect(s.edges.length).toBe(dims === 2 ? 5 : 18);
      expect(s.surface.length).toBe(dims === 2 ? 4 : 12);
      expect(s.restVolume).toBeCloseTo(1, 13);
      const end = run(s, 60);
      expect(end.volume).toBeCloseTo(dims === 2 ? 1.0000361204147339 : 0.9998343586921692, 6);
      expect(end.invertedCells).toEqual([]);
      const dense = addSoftBody(scene(), {
        ...softGrid(v(4, 2), v(1, 2, 3), v(4, 3, 3)),
        particleRadius: 0,
      });
      expect(dense.cells.length).toBe(dims === 2 ? 12 : 60);
      expect(dense.surface.length).toBe(dims === 2 ? 10 : 64);
      expect(dense.restVolume).toBeCloseTo(dims === 2 ? 8 : 48, 12);
    });

    it('exchanges the measured 2 N s impact with a moving rigid body in a single step', () => {
      const world = scene();
      const h = addBody(world, {
        type: 'dynamic',
        position: v(-0.5, 0),
        linearVelocity: v(3, 0),
        mass: 2,
      });
      addCollider(world, h, {
        density: 1,
        contributesMass: false,
        friction: 0,
        restitution: 0,
        shape: dims === 2 ? { type: 'circle', radius: 0.25 } : { type: 'sphere', radius: 0.25 },
      });
      const s = addSoftBody(world, {
        ...softRope(v(0, 0), v(0, 1), 2),
        particleRadius: 0.25,
        collider: { friction: 0, restitution: 0 },
      });
      const impulses: number[] = [];
      stepSoftBodies(world, [s], dt, {
        iterations: 4,
        hooks: { postSolve: (p) => impulses.push(p.normalImpulse) },
      });
      expect(impulses).toEqual([2]);
      const state = softState(s);
      expect(state.velocities).toEqual([v(2, 0), v(0, 0)]);
      expect(getLinearVelocity(world, h)).toEqual(v(2, 0));
      expect(state.positions[0]![0]!).toBeCloseTo(2 * dt, 12);
      expect(Math.abs(state.positions[0]![0]! - 0.016566351056098938)).toBeLessThan(0.000101);
      expect(Math.abs(getPosition(world, h)[0]! + 0.4832831621170044)).toBeLessThan(0.000051);
    });

    it('returns reaction forces through a live joint and retains momentum on detachment', () => {
      const world = scene();
      const s = addSoftBody(world, {
        ...softRope(v(0, 0), v(1, 0), 2),
        particleRadius: 0,
        material: { edgeHertz: 5 },
      });
      const rigid = addBody(world, {
        type: 'dynamic',
        mass: 2,
        position: v(1, 0),
        linearVelocity: v(3, 0),
      });
      const joint = attachSoftParticle(s, 1, rigid);
      expect(() => setSoftPinned(s, 1, true)).toThrow();
      const first = run(s, 1, 2);
      expect(first.velocities[1]![0]!).toBeCloseTo(1.8760287761688232, 6);
      expect(first.velocities[0]![0]!).toBeCloseTo(0.3719136714935303, 6);
      const end = run(s, 9, 12);
      const speed = getLinearVelocity(world, rigid)[0]!;
      expect(end.velocities[1]![0]!).toBeCloseTo(speed, 11);
      expect(2 * speed + end.velocities[0]![0]! + end.velocities[1]![0]!).toBeCloseTo(6, 11);
      expect(detachSoftParticle(s, 1)).toBe(true);
      expect(detachSoftParticle(s, 1)).toBe(false);
      expect(getJoint(world, joint)).toBeUndefined();
      run(s, 2);
      expect(getLinearVelocity(world, rigid)[0]!).toBe(speed);
      attachSoftParticle(s, 0, rigid);
      removeSoftBody(s);
      expect(bodyCount(world)).toBe(1);
    });

    it('applies off-centre angular impulse to the attached rigid body', () => {
      const world = scene();
      const s = addSoftBody(world, { positions: [v(0, 1)] });
      const h = addBody(world, {
        type: 'dynamic',
        mass: 2,
        inertia: dims === 2 ? [1] : [1, 1, 1],
        linearVelocity: v(3, 0),
      });
      attachSoftParticle(s, 0, h);
      // The contact effective inverse mass is 1/2 + 1/1 + 1^2/1.
      expect(run(s, 1).velocities[0]![0]!).toBeCloseTo(1.2, 12);
      expect(getAngularVelocity(world, h).at(-1)!).toBeCloseTo(1.2, 12);
      removeBody(world, h);
      setSoftPinned(s, 0, true);
      expect(s.attachments.size).toBe(0);
    });

    it('supports self-contact across a cut and respects the external contact filter', () => {
      const world = scene();
      const s = addSoftBody(world, {
        ...softRope(v(-0.25, 0), v(0.25, 0), 2),
        selfContacts: true,
        material: { edgeHertz: 0 },
      });
      const left = s.particles[0]!,
        right = s.particles[1]!;
      setLinearVelocity(world, left, v(1, 0));
      setLinearVelocity(world, right, v(-1, 0));
      expect(run(s, 1).velocities[0]).toEqual(v(1, 0));
      setPosition(world, left, v(-0.25, 0));
      setPosition(world, right, v(0.25, 0));
      tearSoftEdges(s, [0]);
      stepSoftBodies(world, [s], dt, { hooks: { filter: () => false } });
      expect(getLinearVelocity(world, left)).toEqual(v(1, 0));
      setPosition(world, left, v(-0.25, 0));
      setPosition(world, right, v(0.25, 0));
      expect(run(s, 1).velocities).toEqual([v(0, 0), v(0, 0)]);
    });

    it('cuts existing edges, drops bend links across the split and keeps original particle IDs', () => {
      const world = scene();
      const s = addSoftBody(world, {
        ...softRope(v(0, 0), v(4, 0), 5),
        particleRadius: 0,
        mass: 10,
      });
      const before = [...s.particles];
      const blade =
        dims === 2 ? [v(1.5, -1), v(1.5, 1)] : [v(1.5, -1, -1), v(1.5, 1, -1), v(1.5, 0, 1)];
      run(s, 1);
      expect(cutSoftBody(s, blade)).toEqual({ edges: [1, 4, 5], cells: [], topologyVersion: 1 });
      expect(cutSoftBody(s, blade).edges).toEqual([]);
      expect(s.particles).toEqual(before);
      expect(softPieces(s)).toEqual([
        [0, 1],
        [2, 3, 4],
      ]);
      applyForce(world, s.particles[1]!, v(120, 0));
      const state = run(s, 10);
      expect(state.velocities[0]![0]!).toBeGreaterThan(0);
      expect(state.velocities[2]).toEqual(v(0, 0));
      expect(state.mass).toBe(10);
    });
  });
}

describe('soft material and topology', () => {
  const scene = () => createWorld({ dims: 2, gravity: [0, 0] });

  it('matches a hanging native 3D cloth with warp, weft, shear and bend springs', () => {
    const w = createWorld({ dims: 3, gravity: [0, -10, 0] });
    const s = addSoftBody(w, {
      ...softCloth([0, 0, 0], [0.5, 0, 0], [0, 0, 0.5], 3, 3),
      particleRadius: 0,
      pinned: [0, 6],
    });
    expect(s.edges.length).toBe(26);
    expect(s.edges.filter((e) => e.bend).length).toBe(6);
    expect(s.surface.length).toBe(8);
    const state = run(s, 60);
    const tip = state.positions[8]!;
    expect(tip[0]!).toBeCloseTo(1.0003979206085205, 6);
    expect(tip[1]!).toBeCloseTo(-0.9943851828575134, 6);
    expect(tip[2]!).toBeCloseTo(0.1414162665605545, 6);
    expect(state.velocities[8]![2]!).toBeCloseTo(-4.7893290519714355, 5);
  });

  it('inflates a translated ring while preserving its center, then vents across a tear', () => {
    const s = addSoftBody(scene(), {
      ...softDisk([1, 3], 1, 12),
      particleRadius: 0,
      material: { edgeHertz: 0, bendHertz: 0, volumeHertz: 5 },
    });
    expect(s.restVolume).toBeCloseTo(3, 12);
    setSoftVolumeFactor(s, 1.21);
    const end = run(s, 120);
    expect(end.volume).toBeCloseTo(3.63, 9);
    expect(end.positions[0]![0]!).toBeCloseTo(2.1, 9);
    expect(end.center[0]!).toBeCloseTo(1, 12);
    expect(end.center[1]!).toBeCloseTo(3, 12);
    expect(tearSoftEdges(s, [0]).edges).toEqual([0, 12, 23]);
    expect(s.surface.length).toBe(11);
    expect(s.volumeFactor).toBe(0);
    expect(() => setSoftVolumeFactor(s, 1)).toThrow();
    expect(stepSoftBodies(s.world, [s], dt).constraints).toBe(0);
  });

  it('solves one global 3D boundary pressure without cell springs or center drift', () => {
    const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
    // A regular tetrahedron dilates homothetically under uniform pressure.
    const s = addSoftBody(w, {
      positions: [
        [3.5, -1.5, 5.5],
        [2.5, -2.5, 5.5],
        [2.5, -1.5, 4.5],
        [3.5, -2.5, 4.5],
      ],
      surface: [
        [1, 2, 3],
        [0, 3, 2],
        [0, 1, 3],
        [0, 2, 1],
      ],
      volumeFactor: 1.2,
      material: { edgeHertz: 0, volumeHertz: 5 },
    });
    const state = run(s, 120);
    expect(s.restVolume).toBeCloseTo(1 / 3, 12);
    expect(state.volume).toBeCloseTo(0.4, 9);
    expect(state.positions[0]![0]!).toBeCloseTo(3 + 0.5 * Math.cbrt(1.2), 9);
    [3, -2, 5].forEach((x, i) => expect(state.center[i]!).toBeCloseTo(x, 11));
  });

  it('recovers a compressed tetrahedron and reports inverted cells and removed facets', () => {
    const w = createWorld({ dims: 3, gravity: [0, 0, 0] });
    const s = addSoftBody(w, {
      positions: [
        [0, 0, 0],
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
      cells: [[0, 2, 1, 3]],
      pinned: [0, 1, 2],
      material: { edgeHertz: 0, volumeHertz: 5 },
    });
    setPosition(w, s.particles[3]!, [0, 0, -0.25]);
    expect(softState(s).invertedCells).toEqual([0]);
    const state = run(s, 120);
    expect(state.invertedCells).toEqual([]);
    expect(state.positions[3]![2]!).toBeCloseTo(1, 8);
    expect(state.volume).toBeCloseTo(1 / 6, 9);
    expect(tearSoftEdges(s, [1]).cells).toEqual([0]);
    expect(s.surface).toEqual([]);
    expect(stepSoftBodies(w, [s], dt).constraints).toBe(0);
  });

  it('retains plastic strain up to the material cap, resets it, and tears across a moving pin', () => {
    const w = scene();
    const s = addSoftBody(w, {
      ...softRope([0, 0], [1, 0], 2),
      pinned: [0, 1],
      particleRadius: 0,
      material: { plasticYield: 0.02, plasticCreep: 120, plasticMax: 0.1 },
    });
    setSoftTarget(s, 1, [1.5, 0]);
    run(s, 1);
    expect(s.edges[0]!.restLength).toBeCloseTo(1.1, 12);
    resetSoftPlasticity(s);
    expect(s.edges[0]!.restLength).toBe(1);
    setSoftMaterial(s, { tearStrain: 0.2 });
    const report = stepSoftBodies(w, [s], dt);
    expect(report.maxStrain).toBeCloseTo(0.5, 12);
    expect(report.tears).toEqual([{ body: 0, edges: [0], cells: [], topologyVersion: 1 }]);
    expect(stepSoftBodies(w, [s], dt).tears).toEqual([]);
  });

  it('supports slack, per-edge tuning, plastic limits and force-driven failure', () => {
    const w = scene();
    const s = addSoftBody(w, {
      positions: [
        [0, 0],
        [1, 0],
      ],
      edges: [[0, 1]],
      pinned: [0],
      material: { tensionOnly: true, tearForce: 1 },
    });
    setPosition(w, s.particles[1]!, [0.7, 0]);
    expect(run(s, 1).velocities[1]).toEqual([0, 0]);
    setPosition(w, s.particles[1]!, [1.2, 0]);
    setSoftEdgeHertz(s, 0, 0);
    expect(run(s, 1).velocities[1]).toEqual([0, 0]);
    setSoftEdgeHertz(s, 0, null);
    const report = stepSoftBodies(w, [s], dt);
    expect(report.tears[0]!.edges).toEqual([0]);
    expect(getLinearVelocity(w, s.particles[1]!)[0]!).toBeLessThan(0);
    expect(() => setSoftEdgeHertz(s, 0, 1)).toThrow();
  });

  it('couples different soft bodies and advances all ordinary bodies once', () => {
    const w = scene();
    const passive = addBody(w, { type: 'dynamic', linearVelocity: [4, 0] });
    const first = addSoftBody(w, { positions: [[-0.5, 0]], particleRadius: 0.5, particleMass: 2 });
    const second = addSoftBody(w, { positions: [[0.5, 0]], particleRadius: 0.5 });
    setLinearVelocity(w, first.particles[0]!, [3, 0]);
    stepSoftBodies(w, [first, second], dt);
    expect(softState(first).velocities[0]).toEqual([2, 0]);
    expect(softState(second).velocities[0]).toEqual([2, 0]);
    expect(getPosition(w, passive)).toEqual([4 * dt, 0]);
    expect(w.steps).toBe(1);
  });

  it('rejects malformed content before allocating or applying edits', () => {
    const w = scene();
    const rope = softRope([0, 0], [1, 0], 2);
    for (const input of [
      { ...rope, particleMass: 0 },
      { ...rope, mass: 2, masses: [1, 1] },
      { ...rope, masses: [1, -1] },
      { ...rope, edges: [[0, 2]] },
      {
        ...rope,
        edges: [
          [0, 1],
          [1, 0],
        ],
      },
      { ...rope, pinned: [0, 0] },
      { ...rope, volumeFactor: 1 },
      { ...rope, material: { edgeHertz: NaN } },
      { ...rope, collider: { friction: -1 } },
      {
        positions: [
          [0, 0],
          [1, 0],
          [2, 0],
        ],
        cells: [[0, 1, 2]],
      },
      {
        positions: [
          [0, 0],
          [1, 0],
          [0, 1],
        ],
        cells: [
          [0, 1, 2],
          [0, 1, 2],
        ],
      },
    ])
      expect(() => addSoftBody(w, input)).toThrow();
    expect(bodyCount(w)).toBe(0);
    expect(() => softGrid([0, 0], [1, 1], [1e5, 1e5])).toThrow();
    expect(() => softCloth([0, 0, 0], [1, 0, 0], [1, 0, 0], 3, 3)).toThrow();
    const s = addSoftBody(w, rope),
      before = checksum(w);
    expect(() => setSoftMaterial(s, { dampingRatio: -1 })).toThrow();
    expect(s.material.dampingRatio).toBe(1);
    expect(() => tearSoftEdges(s, [0, 42])).toThrow();
    expect(s.edges[0]!.active).toBe(true);
    expect(() =>
      cutSoftBody(s, [
        [0, 0],
        [0, 0],
      ])
    ).toThrow();
    expect(() => stepSoftBodies(w, [s, s], dt)).toThrow();
    expect(() => stepSoftBodies(scene(), [s], dt)).toThrow();
    expect(() => stepSoftBodies(w, [s], 0)).toThrow();
    expect(() => stepSoftBodies(w, [s], dt, { iterations: 1.5 })).toThrow();
    expect(checksum(w)).toBe(before);
    removeBody(w, s.particles[1]!);
    expect(() => stepSoftBodies(w, [s], dt)).toThrow();
    expect(w.steps).toBe(0);
    removeSoftBody(s);
    expect(bodyCount(w)).toBe(0);
  });
});
