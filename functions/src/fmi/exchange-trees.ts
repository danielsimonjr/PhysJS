import { quaternionMultiply } from '@danielsimonjr/mathts-functions';
import { scale } from '../collision/vector';
import { closureState, planetaryGeometry, type ProjectionRow } from '../multibody/loops';
import { forwardDynamicsWithRows, jointSpaceMobility } from '../multibody/dynamics';
import { checkedRotation, type Multibody, type MultibodyDrive } from '../multibody/model';
import { sphericalError } from '../multibody/spherical';
import type { LoadedScenario } from '../scenario';
import { linkMarkers } from './mechanisms';

interface TreeStopSpec {
  readonly modeIndex: number;
  readonly qIndex: number;
  readonly dof: number;
  readonly lower: number;
  readonly upper: number;
  readonly lowerIndicator: number;
  readonly upperIndicator: number;
}

const POS_CLEAR = 1e-11;
const TOUCH_EPS = 1e-9;
const VEL_EPS = 1e-9;
/** Equal limits leave no travel. The stop then holds the link in both directions. */
const isHeld = (s: TreeStopSpec) => s.lower === s.upper;
const DUMMY_LOOP = Object.freeze({ stabilization: 0, impulse: new Float64Array(1) });

function applyDrives(m: Multibody, efforts: Float64Array, out?: Float64Array) {
  const { position: q, velocity: v } = m;
  function motor(
    i: number,
    error: number,
    speed: number,
    d: Pick<MultibodyDrive, 'stiffness' | 'damping' | 'maxEffort'>
  ) {
    const u = d.stiffness * error + d.damping * (speed - v[i]!);
    efforts[i]! += Math.max(-d.maxEffort, Math.min(d.maxEffort, u));
  }
  for (const { dof, qIndex, drive, floating, spherical } of m.links) {
    if (dof < 0) continue;
    if (!spherical && !floating) {
      if (out) out[qIndex] = v[dof]!;
      if (drive) motor(dof, drive.target - q[qIndex]!, drive.speed ?? 0, drive);
      continue;
    }
    if (floating && out) out.set(v.subarray(dof, dof + 3), qIndex);
    const a = qIndex + (floating ? 3 : 0);
    const b = dof + (floating ? 3 : 0);
    const rot = q.subarray(a, a + 4);
    const omega = [0, ...v.subarray(b, b + 3)];
    if (out) out.set(scale(quaternionMultiply(omega, Array.from(rot)), 0.5), a);
    const servo = spherical?.drive;
    if (servo) {
      const error = sphericalError(Array.from(servo.target), checkedRotation(rot));
      error.forEach((x, i) => motor(b + i, x, servo.speed?.[i] ?? 0, servo));
    }
  }
}

function buildActiveStopRows(
  m: Multibody,
  stops: readonly TreeStopSpec[],
  modes: Uint8Array
): { rows: ProjectionRow[]; activeStops: { stop: TreeStopSpec; side: 1 | 2 }[] } {
  const rows: ProjectionRow[] = [];
  const activeStops: { stop: TreeStopSpec; side: 1 | 2 }[] = [];
  for (const stop of stops) {
    const state = isHeld(stop) ? 1 : modes[stop.modeIndex]!;
    if (state !== 1 && state !== 2) continue;
    const jac = new Array<number>(m.velocity.length).fill(0);
    jac[stop.dof] = state === 1 ? 1 : -1;
    rows.push({
      loop: DUMMY_LOOP,
      direction: [1],
      jac,
      error: 0,
      bias: 0,
    });
    activeStops.push({ stop, side: state });
  }
  return { rows, activeStops };
}

// The state of each mechanism is its complete position vector followed by
// its velocity vector. Fixed nodes consume no space. Use numerical labels
// because authored IDs need not be valid FMI structured identifiers.
export function exchangeTrees(
  scene: LoadedScenario,
  initial: number[],
  quaternions: number[],
  variable: (name: string, unit: string, rateUnit: string) => void,
  addIndicator?: (name: string) => number
) {
  const reduced = scene.reduced;
  if (!reduced) return;
  const reducedScene = reduced;
  if (reducedScene.joints.length || reducedScene.shaftNetwork)
    throw new TypeError('model exchange does not support cross-mechanism constraints');
  let modeCount = 0;
  const entries = Array.from(reduced.mechanisms, ([id, entry], index) => {
    const m = entry.multibody;
    if (
      m.clutches?.length ||
      m.torqueConverters?.length ||
      m.shaftEngines?.length ||
      m.shaftGearboxes?.length ||
      m.planetaries?.some((p) => p.mesh || p.bearings) ||
      m.mimics?.some((c) => c.backlash) ||
      m.links.some((l) => l.spherical?.coneAngle !== undefined || l.spherical?.twistLimits)
    )
      throw new TypeError('model exchange cannot advance joint stops, backlash or shaft devices');
    // There is no projection impulse at initialization. Detect incompatible
    // initial conditions before integrating the acceleration-level equations.
    for (const loop of m.loops ?? []) {
      const { error, speed, angularError, angularSpeed } = closureState(loop, m, m);
      if ([error, speed, angularError, angularSpeed].some((x) => Math.abs(x) > 1e-9))
        throw new RangeError('inconsistent initial closure ' + loop.id);
    }
    for (const p of m.planetaries ?? []) {
      const { jac, error } = planetaryGeometry(m, p);
      const speed = jac.reduce((sum, c, i) => sum + c * m.velocity[i]!, 0);
      if (Math.abs(error) > 1e-9 || Math.abs(speed) > 1e-9)
        throw new RangeError('inconsistent initial planetary ' + p.id);
    }
    const start = initial.length,
      split = start + m.position.length,
      end = split + m.velocity.length;
    const labels = new Array<[string, string, string]>(end - start);
    const stops: TreeStopSpec[] = [];
    for (const [j, { qIndex, dof, floating, rotary, spherical, limits }] of m.links.entries()) {
      if (dof < 0) continue;
      const prefix = 'Tree' + (index + 1) + '.link' + (j + 1) + '.';
      const speed = m.position.length + dof;
      if (!floating && !spherical) {
        labels[qIndex] = rotary
          ? [prefix + 'angle', 'rad', '1/s']
          : [prefix + 'distance', 'm', 'm/s'];
        labels[speed] = rotary
          ? [prefix + 'omega', '1/s', '1/s2']
          : [prefix + 'speed', 'm/s', 'm/s2'];
        if (limits) {
          if (!addIndicator)
            throw new TypeError(
              'model exchange cannot advance joint stops, backlash or shaft devices'
            );
          stops.push({
            modeIndex: modeCount++,
            qIndex,
            dof,
            lower: limits[0]!,
            upper: limits[1]!,
            lowerIndicator: addIndicator(`event.tree${index + 1}.link${j + 1}.lower`),
            upperIndicator: addIndicator(`event.tree${index + 1}.link${j + 1}.upper`),
          });
        }
        continue;
      }
      const shift = floating ? 3 : 0;
      quaternions.push(start + qIndex + shift);
      for (const [k, c] of Array.from('wxyz').entries())
        labels[qIndex + shift + k] = [prefix + 'q' + c, '1', '1/s'];
      for (const [k, c] of Array.from('xyz').entries()) {
        if (floating) {
          labels[qIndex + k] = [prefix + c, 'm', 'm/s'];
          labels[speed + k] = [prefix + 'v' + c, 'm/s', 'm/s2'];
        }
        labels[speed + shift + k] = [prefix + 'w' + c, '1/s', '1/s2'];
      }
    }
    initial.push(...m.position, ...m.velocity);
    for (const label of labels) variable(...label);
    return { id, entry, start, split, end, stops };
  });

  function stage(time: number, x: Float64Array, modes: Uint8Array, indicatorsOut?: Float64Array) {
    const mechanisms = new Map(
      entries.map(({ id, entry, start, split, end }) => {
        const multibody = {
          ...entry.multibody,
          time,
          position: x.subarray(start, split),
          velocity: x.subarray(split, end),
        };
        return [id, { ...entry, multibody }] as const;
      })
    );
    const read = linkMarkers({ ...scene, reduced: { ...reducedScene, mechanisms } });
    const efforts = new Map<string, Float64Array>();
    return {
      read,
      efforts,
      write(out: Float64Array) {
        for (const { id, start, end, stops } of entries) {
          const m = mechanisms.get(id)!.multibody;
          const eff = (efforts.get(id) ?? new Float64Array(m.velocity.length)).slice();
          const block = out.subarray(start, end);
          applyDrives(m, eff, block);
          const { rows, activeStops } = buildActiveStopRows(m, stops, modes);
          const { acceleration, reactions } = forwardDynamicsWithRows(m, eff, rows);
          block.set(acceleration, m.position.length);
          if (indicatorsOut && stops.length) {
            const extraOffset = reactions.length - activeStops.length;
            const reactionByMode = new Map<number, number>();
            for (let k = 0; k < activeStops.length; k++) {
              reactionByMode.set(activeStops[k]!.stop.modeIndex, reactions[extraOffset + k]!);
            }
            for (const stop of stops) {
              if (isHeld(stop)) {
                // No event can release this stop.
                indicatorsOut[stop.lowerIndicator] = indicatorsOut[stop.upperIndicator] = 1;
                continue;
              }
              const q = m.position[stop.qIndex]!;
              const st = modes[stop.modeIndex]!;
              indicatorsOut[stop.lowerIndicator] =
                st === 1 ? (reactionByMode.get(stop.modeIndex) ?? 0) : q - stop.lower;
              indicatorsOut[stop.upperIndicator] =
                st === 2 ? (reactionByMode.get(stop.modeIndex) ?? 0) : stop.upper - q;
            }
          }
        }
      },
    };
  }

  function updateDiscreteStates(
    time: number,
    x: Float64Array,
    modes: Uint8Array,
    populateEfforts: (st: ReturnType<typeof stage>) => void
  ): boolean {
    if (modeCount === 0) return false;
    const before = x.slice();
    for (const { id, entry, start, split, end, stops } of entries) {
      if (!stops.length) continue;
      const m = {
        ...entry.multibody,
        time,
        position: x.subarray(start, split),
        velocity: x.subarray(split, end),
      };
      // 1. Joint-space PGS impulse for touching stops
      const mobility = jointSpaceMobility(m);
      const effDiag = stops.map((s) => {
        const unitVec = new Array<number>(m.velocity.length).fill(0);
        unitVec[s.dof] = 1;
        const col = mobility(unitVec);
        return { col, d: col[s.dof]! };
      });
      const impulses = new Float64Array(stops.length);
      for (let sweep = 0; sweep < 40; sweep++) {
        let maxD = 0;
        for (let i = 0; i < stops.length; i++) {
          const s = stops[i]!;
          const q = m.position[s.qIndex]!;
          const v = m.velocity[s.dof]!;
          const atLower = q - s.lower <= TOUCH_EPS;
          const atUpper = s.upper - q <= TOUCH_EPS;
          if (!atLower && !atUpper) continue;
          const diag = effDiag[i]!.d;
          if (diag <= 1e-18) continue;
          let targetImpulse = impulses[i]!;
          if (isHeld(s)) targetImpulse = impulses[i]! - v / diag;
          else if (atLower) targetImpulse = Math.max(0, impulses[i]! - v / diag);
          else if (atUpper) targetImpulse = Math.min(0, impulses[i]! - v / diag);
          const delta = targetImpulse - impulses[i]!;
          if (Math.abs(delta) > 0) {
            impulses[i] = targetImpulse;
            maxD = Math.max(maxD, Math.abs(delta));
            const col = effDiag[i]!.col;
            for (let k = 0; k < col.length; k++) m.velocity[k]! += delta * col[k]!;
          }
        }
        if (maxD < 1e-13) break;
      }

      // 2. Clamp overshoot and provisionally set stop modes
      for (const s of stops) {
        const q = m.position[s.qIndex]!;
        const v = m.velocity[s.dof]!;
        if (isHeld(s)) {
          m.position[s.qIndex] = s.lower;
          m.velocity[s.dof] = 0;
          modes[s.modeIndex] = 1;
        } else if (q - s.lower <= TOUCH_EPS) {
          if (v > VEL_EPS) {
            modes[s.modeIndex] = 0;
            if (q - s.lower <= POS_CLEAR) m.position[s.qIndex] = s.lower + POS_CLEAR;
          } else {
            if (q < s.lower) m.position[s.qIndex] = s.lower;
            m.velocity[s.dof] = 0;
            modes[s.modeIndex] = 1;
          }
        } else if (s.upper - q <= TOUCH_EPS) {
          if (v < -VEL_EPS) {
            modes[s.modeIndex] = 0;
            if (s.upper - q <= POS_CLEAR) m.position[s.qIndex] = s.upper - POS_CLEAR;
          } else {
            if (q > s.upper) m.position[s.qIndex] = s.upper;
            m.velocity[s.dof] = 0;
            modes[s.modeIndex] = 2;
          }
        } else {
          modes[s.modeIndex] = 0;
        }
      }

      // 3. Acceleration-level active-set consistency check
      for (let iter = 0; iter < 2 * stops.length + 4; iter++) {
        const st = stage(time, x, modes);
        populateEfforts(st);
        const eff = (st.efforts.get(id) ?? new Float64Array(m.velocity.length)).slice();
        applyDrives(m, eff);
        const { rows, activeStops } = buildActiveStopRows(m, stops, modes);
        const { acceleration, reactions } = forwardDynamicsWithRows(m, eff, rows);
        const extraOffset = reactions.length - activeStops.length;
        const reactionByMode = new Map<number, number>();
        for (let k = 0; k < activeStops.length; k++) {
          reactionByMode.set(activeStops[k]!.stop.modeIndex, reactions[extraOffset + k]!);
        }
        let changed = false;
        for (const s of stops) {
          if (isHeld(s)) continue;
          const cur = modes[s.modeIndex]!;
          const q = m.position[s.qIndex]!;
          const v = m.velocity[s.dof]!;
          const a = acceleration[s.dof]!;
          if (cur === 1) {
            if ((reactionByMode.get(s.modeIndex) ?? 0) <= 1e-12) {
              modes[s.modeIndex] = 0;
              if (q - s.lower <= POS_CLEAR) m.position[s.qIndex] = s.lower + POS_CLEAR;
              changed = true;
            }
          } else if (cur === 2) {
            if ((reactionByMode.get(s.modeIndex) ?? 0) <= 1e-12) {
              modes[s.modeIndex] = 0;
              if (s.upper - q <= POS_CLEAR) m.position[s.qIndex] = s.upper - POS_CLEAR;
              changed = true;
            }
          } else {
            if (q - s.lower <= TOUCH_EPS && Math.abs(v) <= VEL_EPS && a < -1e-9) {
              modes[s.modeIndex] = 1;
              changed = true;
            } else if (s.upper - q <= TOUCH_EPS && Math.abs(v) <= VEL_EPS && a > 1e-9) {
              modes[s.modeIndex] = 2;
              changed = true;
            }
          }
        }
        if (!changed) break;
      }
    }
    for (let i = 0; i < x.length; i++) if (x[i] !== before[i]) return true;
    return false;
  }

  return {
    modeByteLength: modeCount,
    createModes: () => new Uint8Array(modeCount),
    resetModes: (m: Uint8Array) => {
      m.fill(0);
    },
    validateModes(bytes: Uint8Array) {
      if (bytes.length !== modeCount || !bytes.every((b) => b <= 2))
        throw new RangeError('invalid reduced stop discrete mode');
      return bytes.slice();
    },
    stage,
    updateDiscreteStates,
  };
}
