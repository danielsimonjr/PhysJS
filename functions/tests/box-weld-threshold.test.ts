import { expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  checksum,
  createWasmStepper,
  getAngularVelocity,
  getJoint,
  getLinearVelocity,
  getPosition,
  getRotation,
  replayBoxRecording,
  seekFrame,
  step,
} from '../src/index';

const capture = (d: number, n: number) =>
  readFileSync(new URL('./fixtures/threshold-' + n + '.b' + d + 'rec', import.meta.url));
const rows = readFileSync(new URL('./fixtures/threshold.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split(','));
const vector = createWasmStepper();

for (const dims of [2, 3])
  for (const substeps of [1, 4]) {
    it(
      'matches Box' +
        dims +
        'D weld event membership, order and body motion at ' +
        substeps +
        ' substeps',
      () => {
        const bytes = capture(dims, substeps);
        const checksums = [];
        for (const advance of [step, vector]) {
          const { world, history, joints, jointEvents } = replayBoxRecording(bytes, {
            weldSolver: 'box',
            advance,
          });
          checksums.push(checksum(world));
          expect(joints.size).toBe(32);
          const ids = [...joints.keys()];
          for (const frame of [1, 2, 3]) {
            seekFrame(world, history, frame);
            const sample = rows.filter(
              ([d, n, f]) => Number(d) === dims && Number(n) === substeps && Number(f) === frame
            );
            expect(sample.length).toBe(32);
            const actual = jointEvents.filter((e) => e.frame === frame);
            const wanted = sample
              .filter((row) => row[8] === '1')
              .map((row) => ids[Number(row[6])]!);
            expect(actual.map((e) => e.jointId)).toEqual(wanted);
            for (const row of sample) {
              const id = ids[Number(row[6])]!;
              const body = getJoint(world, joints.get(id)!)!.bodyB;
              const event = actual.find((e) => e.jointId === id);
              if (event)
                expect(row[3] === 'x' ? event.force : event.torque).toBeGreaterThanOrEqual(
                  Number(row[7])
                );
              const rotation = getRotation(world, body);
              const angle = dims === 2 ? rotation[0]! : 2 * Math.atan2(rotation[3]!, rotation[0]!);
              expect(Math.abs(getPosition(world, body)[0]! - Number(row[9]))).toBeLessThan(8e-9);
              expect(Math.abs(angle - Number(row[10]))).toBeLessThan(
                substeps === 1 ? 2.2e-5 : 2.3e-7
              );
              expect(Math.abs(getLinearVelocity(world, body)[0]! - Number(row[11]))).toBeLessThan(
                2.4e-7
              );
              expect(
                Math.abs(getAngularVelocity(world, body).at(-1)! - Number(row[12]))
              ).toBeLessThan(substeps === 1 ? 1.6e-4 : 6e-6);
            }
          }
        }
        expect(checksums[0]).toBe(checksums[1]);
      }
    );
  }

it('preserves iterative replay and distinguishes a transient load from the final reaction', () => {
  const data = capture(2, 1);
  const legacy = replayBoxRecording(data);
  const explicit = replayBoxRecording(data, { weldSolver: 'iterative' });
  const single = replayBoxRecording(data, { weldSolver: 'box' });
  expect(explicit.jointEvents).toEqual(legacy.jointEvents);
  expect(checksum(explicit.world)).toBe(checksum(legacy.world));
  const lastOfThirdPair = [...single.joints.keys()][5]!;
  expect(single.jointEvents.some((e) => e.frame === 1 && e.jointId === lastOfThirdPair)).toBe(true);
  expect(legacy.jointEvents.some((e) => e.frame === 1 && e.jointId === lastOfThirdPair)).toBe(
    false
  );
  expect(() => replayBoxRecording(data, { weldSolver: 'approximate' as 'box' })).toThrow(
    'weld solver'
  );
});
