import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  decodeBoxSnapshot,
  getJointReaction,
  getLinearVelocity,
  getPosition,
  replayBoxCommands,
  replayBoxRecording,
  restore,
  seekFrame,
  snapshot,
  step,
} from '../src/index';
import { commandsAfterFrame } from './box-frame';

const wasm = createWasmStepper();
const data = (name: string) =>
  readFileSync(new URL('./fixtures/permutation' + name, import.meta.url));
const options = {
  constraintOrder: 'box',
  reportContactImpulses: true,
  contactSubscriptions: 'creation',
} as const;
const samples = data('s.txt')
  .toString()
  .trim()
  .split('\n')
  .slice(1)
  .map((s) => s.split(' ').map(Number));
// Order of body creation in the C client. The central ball is 0, its
// linked neighbour 21 and the four independently loaded balls 22..25.
const layouts = [
  [0, 21, 22, 23, 24, 25],
  [25, 23, 21, 22, 24, 0],
  [24, 0, 22, 25, 21, 23],
  [23, 25, 0, 24, 22, 21],
];

for (const dims of [2, 3] as const)
  for (const [index, layout] of layouts.entries()) {
    it(
      'allocates Box' + dims + 'D contacts after simultaneous proxy changes, layout ' + index,
      () => {
        const bytes = data('-' + index + '.b' + dims + 'rec');
        const native = samples.filter(([d, l]) => d === dims && l === index);
        expect(native).toHaveLength(7);
        const initial = decodeBoxSnapshot(bytes, options);
        // Layout 3 builds the mechanism from scratch in the command stream.
        const base = index === 3 ? 2 : 0;
        expect(initial.bodies.size).toBe(base ? 0 : 26);
        let digest: string | undefined;
        for (const advance of [step, wasm]) {
          const full = replayBoxCommands(bytes, initial.world, { ...initial, ...options, advance });
          const { world, history, contactImpulseHistory } = full;
          digest ??= checksum(world);
          expect(checksum(world)).toBe(digest);
          const all = [...full.bodies.values()],
            colliders = [...full.shapes.values()];
          const bodies = [0, 21, 22, 23, 24, 25].map((i) => all[layout.indexOf(i)]!);
          const rod = [...full.joints.values()].at(-1)!;
          for (const row of native) {
            const t = row[2]!,
              frame = t + base;
            seekFrame(world, history, frame);
            const graph = world.solver.box2D ?? world.solver.box3D!;
            expect(graph.allocated!.pairs).toHaveLength(row[3]!);
            expect([...graph.colors.values()].filter((c) => c === 23)).toHaveLength(row[4]!);
            const reports = contactImpulseHistory.get(frame);
            if (frame) {
              const events = full.pairEvents.filter((e) => e.frame === frame);
              expect(events.filter((e) => e.event.type === 'contactBegin')).toHaveLength(row[5]!);
              expect(events.filter((e) => e.event.type === 'contactEnd')).toHaveLength(row[6]!);
              expect(reports!).toHaveLength(row[3]!);
            }
            for (const [i, h] of bodies.entries()) {
              expect(Math.abs(getPosition(world, h)[0]! - row[7 + 2 * i]!)).toBeLessThan(1.1e-7);
              expect(Math.abs(getLinearVelocity(world, h)[0]! - row[8 + 2 * i]!)).toBeLessThan(
                dims === 2 ? 5.7e-6 : 9e-6
              );
            }
            expect(Math.abs(getJointReaction(world, rod).force[0]! - row[19]!)).toBeLessThan(
              dims === 2 ? 0.00091 : 0.00004
            );
            for (let k = 0; k < 4; k++) {
              const h = colliders[layout.indexOf(22 + k)]!;
              const owns = (p: { colliderA: number; colliderB: number }) =>
                p.colliderA === h || p.colliderB === h;
              const pair = graph.allocated!.pairs.find(owns);
              const slot = row[20 + 3 * k]!;
              expect(pair ? pair.slot! + 1 : 0).toBe(slot);
              if (!slot || !reports) continue;
              const impulse = reports.find(owns)!;
              expect(Math.abs(impulse.normalImpulse - row[21 + 3 * k]!)).toBeLessThan(4.6e-6);
              expect(Math.abs(impulse.totalNormalImpulse - row[22 + 3 * k]!)).toBeLessThan(9.6e-6);
              const sign = k === 0 || k === 3 ? 1 : -1;
              const mass = Math.PI / (dims === 2 ? 4 : 6);
              const transferred = mass * (sign * row[12 + 2 * k]! + 0.8 * (k + 1));
              expect(Math.abs(impulse.transferredNormalImpulse - transferred)).toBeLessThan(5e-6);
            }
          }
          // Resume either with two empty slots, or just before a full rebuild.
          const cut = base + (advance === step ? 3 : 4);
          seekFrame(world, history, cut);
          restore(world, snapshot(world));
          if (dims === 2) {
            const slots = full.massHistory.get(cut)!.shapeSlots!;
            expect(slots).toEqual(full.shapeSlotHistory.get(cut)!);
            expect(slots.live.size).toBe(full.shapeParts.size);
            if (base) expect(initial.shapeSlots!.live.size).toBe(0);
          }
          const restart = replayBoxCommands(commandsAfterFrame(bytes, cut), world, {
            ...initial,
            ...options,
            ...full.massHistory.get(cut)!,
            bodies: full.bodies,
            shapeParts: full.shapeParts,
            ...(dims === 2 && advance !== step && { shapeSlots: full.shapeSlotHistory.get(cut)! }),
            subscriptions: full.subscriptionHistory.get(cut)!,
            shapeFilters: full.filterHistory.get(cut)!,
            surfaces: full.surfaceHistory.get(cut)!,
            jointState: structuredClone(full.jointHistory.get(cut)!),
            contactState: structuredClone(full.contactHistory.get(cut)!),
            advance: advance === step ? wasm : step,
          });
          expect(checksum(restart.world)).toBe(digest);
          for (const [i, reports] of restart.contactImpulseHistory)
            expect(reports).toEqual(contactImpulseHistory.get(i + cut)!);
        }
        if (base)
          expect(checksum(replayBoxRecording(bytes, { constraintOrder: 'box' }).world)).toBe(
            digest!
          );
      },
      120000
    );
  }

it('rejects cyclic spatial proxy branches and free lists before ordered replay', () => {
  const src = data('-0.b3rec');
  const magic = Buffer.alloc(8);
  magic.writeBigUInt64LE(0x93edaf889fd30b4an);
  const tree = src.lastIndexOf(magic);
  expect(tree).toBeGreaterThan(0);
  for (const [header, field] of [
    [8, 32],
    [20, 40],
  ] as const) {
    const bytes = Buffer.from(src);
    const node = bytes.readInt32LE(tree + header);
    expect(node).toBeGreaterThanOrEqual(0);
    bytes.writeInt32LE(node, tree + 28 + 48 * node + field);
    expect(() => decodeBoxSnapshot(bytes, options)).toThrow(/discovery/);
  }
});

it('rejects an inconsistent contact list before inferring pair ages', () => {
  for (const dims of [2, 3]) {
    const bytes = data('-0.b' + dims + 'rec');
    // First allocated slot. The hub is endpoint A in the planar capture
    // and endpoint B in the spatial one. Its newer neighbour is slot 1.
    const edges = Buffer.alloc(24);
    const hub = [0, dims, -1],
      ball = [2, -1, -1];
    const values = dims === 2 ? [...hub, ...ball] : [...ball, ...hub];
    values.forEach((x, i) => edges.writeInt32LE(x, 4 * i));
    const at = bytes.indexOf(edges);
    expect(at).toBeGreaterThan(0);
    bytes.writeInt32LE(-1, at + (dims === 2 ? 4 : 16));
    expect(() => decodeBoxSnapshot(bytes, options)).toThrow(/contact list/);
  }
});

it('restores static, kinematic and dynamic moves and rejects a duplicate queued leaf', () => {
  const bytes = readFileSync(new URL('./fixtures/box-proxy.b3rec', import.meta.url));
  const initial = decodeBoxSnapshot(bytes, options);
  const discovery = initial.world.solver.box3D!.discovery!;
  const moved = new Set(discovery.moves);
  expect(moved.size).toBe(24);
  for (const tree of discovery.trees)
    expect([...tree.nodes.values()].some((n) => n.collider && moved.has(n.collider))).toBe(true);
  const magic = Buffer.alloc(8);
  magic.writeBigUInt64LE(0x93edaf889fd30b4an);
  const tree = bytes.lastIndexOf(magic);
  let at = tree + 28 + 48 * bytes.readInt32LE(tree + 16);
  // The three bitsets precede the move queue in the native image.
  for (let i = 0; i < 3; i++) at += 4 + 8 * bytes.readInt32LE(at);
  expect(bytes.readInt32LE(at)).toBe(24);
  bytes.writeInt32LE(bytes.readInt32LE(at + 4), at + 8);
  expect(() => decodeBoxSnapshot(bytes, options)).toThrow(/moved proxy/);
});
