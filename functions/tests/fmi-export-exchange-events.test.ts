import { describe, expect, it } from 'bun:test';
import {
  exportFmi3ModelExchange,
  parseFmi3ModelExchangeDescription,
  startFmi3ModelExchange,
  type FmiXmlNode,
  type Scenario,
} from '../src/index';

/** Minimal XML parser for self-contained FMI 3.0 modelDescription.xml round-trip checks. */
function parseXml(xml: string): FmiXmlNode {
  const cleaned = xml.replace(/<\?[\s\S]*?\?>/g, '').trim();
  const stack: {
    nodeName: string;
    nodeType: number;
    childNodes: FmiXmlNode[];
    getAttribute(name: string): string | null;
  }[] = [];
  let root: FmiXmlNode | undefined;
  const tagRe = /<\/?([A-Za-z_][\w:.-]*)([^>]*?)(\/?)>/g;
  let m: RegExpExecArray | null;
  while ((m = tagRe.exec(cleaned)) !== null) {
    const raw = m[0]!;
    const nodeName = m[1]!;
    const attrStr = m[2]!;
    const selfClosing = m[3] === '/';
    if (raw.startsWith('</')) {
      const done = stack.pop()!;
      if (stack.length === 0) root = done;
      continue;
    }
    const attributes: Record<string, string> = {};
    const attrRe = /([A-Za-z_][\w:.-]*)="([^"]*)"/g;
    let am: RegExpExecArray | null;
    while ((am = attrRe.exec(attrStr)) !== null) {
      attributes[am[1]!] = am[2]!;
    }
    const node = {
      nodeName,
      nodeType: 1,
      childNodes: [] as FmiXmlNode[],
      getAttribute: (name: string) => attributes[name] ?? null,
    };
    if (stack.length > 0) stack[stack.length - 1]!.childNodes.push(node);
    if (!selfClosing) stack.push(node);
    else if (stack.length === 0) root = node;
  }
  if (!root) throw new Error('Failed to parse XML');
  return root;
}

describe('event-bearing FMI 3.0 Model Exchange export', () => {
  it('emits valid FMI 3.0 EventIndicator XML, strict ModelStructure order, and 6-field updateDiscreteStates', () => {
    const scenario: Scenario = {
      version: 1,
      world: { dims: 2, gravity: [0, -10] },
      assets: [
        {
          id: 'floor',
          body: { type: 'static' },
          colliders: [
            {
              shape: { type: 'halfSpace2d', normal: [0, 1] },
              density: 1,
              friction: 0.3,
              restitution: 0.5,
            },
          ],
        },
        {
          id: 'box',
          body: { type: 'dynamic', mass: 1, inertia: [1] },
          colliders: [
            {
              shape: { type: 'rectangle', halfExtents: [0.5, 0.5] },
              density: 1,
              friction: 0.3,
              restitution: 0.5,
            },
          ],
        },
      ],
      instances: [
        { id: 'ground', asset: 'floor', position: [0, 0] },
        { id: 'crate', asset: 'box', position: [0, 2] },
      ],
    };
    const model = exportFmi3ModelExchange(scenario, {
      modelIdentifier: 'DropBox',
      ports: [{ name: 'crate', body: 'crate', loads: true }],
    });
    expect(model.description.eventIndicators).toBe(2); // normal + friction
    expect(model.description.needsCompletedStep).toBe(true);

    // Round-trip through PhysJS's own FMI 3.0 Model Exchange XML parser
    const parsed = parseFmi3ModelExchangeDescription(parseXml(model.modelDescriptionXml));
    expect(parsed.eventIndicators).toBe(model.description.eventIndicators);
    expect(parsed.indicatorVariables).toEqual(model.description.indicatorVariables);
    expect(parsed.continuousStates).toEqual(model.description.continuousStates);
    expect(parsed.continuousStateCount).toBe(model.description.continuousStateCount);
    expect(parsed.needsCompletedStep).toBe(true);

    // Strict FMI 3.0 ModelStructure ordering: Output -> ContinuousStateDerivative -> InitialUnknown -> EventIndicator
    const structureXml = model.modelDescriptionXml
      .split('<ModelStructure>')[1]!
      .split('</ModelStructure>')[0]!;
    const lastUnknown = structureXml.lastIndexOf('<InitialUnknown ');
    const firstIndicator = structureXml.indexOf('<EventIndicator ');
    expect(firstIndicator).toBeGreaterThan(lastUnknown);
    // Indicators must not leak into InitialUnknown or carry derivative attributes
    for (const ref of model.description.variables.slice(-2).map((v) => v.reference)) {
      expect(structureXml).not.toContain(`<InitialUnknown valueReference="${ref}"`);
      expect(structureXml).toContain(`<EventIndicator valueReference="${ref}"`);
      expect(model.modelDescriptionXml).not.toContain(
        `valueReference="${ref}" causality="local" variability="continuous" initial="calculated" derivative=`
      );
    }

    // Check 6-field updateDiscreteStates return shape
    const inst = model.instantiate();
    inst.enterInitializationMode(undefined, 0, undefined);
    inst.exitInitializationMode();
    const upd = inst.updateDiscreteStates();
    expect(upd.newDiscreteStatesNeeded).toBe(false);
    expect(upd.terminateSimulation).toBe(false);
    expect(upd.nominalsOfContinuousStatesChanged).toBe(false);
    expect(upd.valuesOfContinuousStatesChanged).toBe(false);
    expect(upd.nextEventTimeDefined).toBe(false);
  });

  it('matches analytical bouncing ball, elastic energy conservation, Zeno arrest, resting contact, and liftoff in 2D and 3D', () => {
    for (const dims of [2, 3] as const) {
      const g = 9.81;
      const R = 0.1;
      const y0 = 1.0;
      const h0 = y0 - R;
      const e = 0.7;
      const makeBall = (restitution: number, restitutionThreshold = 0): Scenario => ({
        version: 1,
        world: {
          dims,
          gravity: dims === 2 ? [0, -g] : [0, -g, 0],
          solver: { restitutionThreshold },
        },
        assets: [
          {
            id: 'floor',
            body: { type: 'static' },
            colliders: [
              {
                shape:
                  dims === 2
                    ? { type: 'halfSpace2d', normal: [0, 1] }
                    : { type: 'halfSpace', normal: [0, 1, 0] },
                density: 1,
                friction: 0,
                restitution,
                combine: { restitution: 'max' },
              },
            ],
          },
          {
            id: 'ball',
            body: { type: 'dynamic', mass: 2, inertia: dims === 2 ? [0.01] : [0.01, 0.01, 0.01] },
            colliders: [
              {
                shape: dims === 2 ? { type: 'circle', radius: R } : { type: 'sphere', radius: R },
                density: 1,
                contributesMass: false,
                friction: 0,
                restitution,
                combine: { restitution: 'max' },
              },
            ],
          },
        ],
        instances: [
          { id: 'ground', asset: 'floor', position: dims === 2 ? [0, 0] : [0, 0, 0] },
          { id: 'b', asset: 'ball', position: dims === 2 ? [0, y0] : [0, y0, 0] },
        ],
      });

      // 1. Damped bounce (e = 0.7): exact first impact time and peak height
      const m = exportFmi3ModelExchange(makeBall(e), {
        modelIdentifier: `Bounce${dims}D`,
        ports: [{ name: 'b', body: 'b', loads: true }],
      });
      const host = startFmi3ModelExchange(m.description, m.instantiate(), { maxStep: 0.005 });
      const t1 = Math.sqrt((2 * h0) / g);
      const v1 = g * t1;
      const tPeak1 = t1 + (e * v1) / g;
      host.advance(tPeak1);
      expect(host.real('b.pos.y')).toBeCloseTo(R + e * e * h0, 7);
      expect(host.real('b.pos_dt.y')).toBeCloseTo(0, 6);
      // Advance far past Zeno accumulation time (t_inf = t1 * (1 + e)/(1 - e) ≈ 2.43 s) -> arrests cleanly into rest!
      const tRest = t1 * ((1 + e) / (1 - e)) + 0.5;
      host.advance(tRest - tPeak1);
      expect(host.real('b.pos.y')).toBeCloseTo(R, 7);
      expect(host.real('b.pos_dt.y')).toBeCloseTo(0, 7);
      // Apply upward FMI force > m*g (2*9.81 = 19.62 N -> apply 29.62 N -> a_y = +5 m/s^2) -> immediate liftoff!
      host.advance(0.1, { 'b.force.y': 2 * g + 10 });
      expect(host.real('b.pos.y')).toBeCloseTo(R + 0.5 * 5 * 0.01, 6);
      expect(host.real('b.pos_dt.y')).toBeCloseTo(5 * 0.1, 6);
      host.terminate();

      // 2. Elastic bounce (e = 1.0): conserves total mechanical energy across 4 bounces
      const mEl = exportFmi3ModelExchange(makeBall(1.0), {
        modelIdentifier: `Elastic${dims}D`,
        ports: [{ name: 'b', body: 'b' }],
      });
      const hEl = startFmi3ModelExchange(mEl.description, mEl.instantiate(), { maxStep: 0.005 });
      const E0 = 2 * g * y0;
      for (let k = 0; k < 20; k++) {
        hEl.advance(0.15);
        const y = hEl.real('b.pos.y');
        const vy = hEl.real('b.pos_dt.y');
        expect(0.5 * 2 * vy * vy + 2 * g * y).toBeCloseTo(E0, 6);
      }
      hEl.terminate();
    }
  });

  it('handles grazing contact without sticking and exact 2-body sphere collisions', () => {
    // 1. Grazing ceiling at apex y = 1.0 (ball starts at y=0.5, vy=sqrt(2*10*0.4)=sqrt(8), R=0.1 -> apex center y=0.9 -> surface y=1.0)
    const grazing: Scenario = {
      version: 1,
      world: { dims: 2, gravity: [0, -10] },
      assets: [
        {
          id: 'ceil',
          body: { type: 'static' },
          colliders: [
            {
              shape: { type: 'halfSpace2d', normal: [0, -1] },
              density: 1,
              restitution: 0,
              friction: 0,
            },
          ],
        },
        {
          id: 'ball',
          body: { type: 'dynamic', mass: 1, inertia: [0.01] },
          colliders: [
            {
              shape: { type: 'circle', radius: 0.1 },
              density: 1,
              contributesMass: false,
              restitution: 0,
              friction: 0,
            },
          ],
        },
      ],
      instances: [
        { id: 'ceiling', asset: 'ceil', position: [0, 1.0] },
        { id: 'b', asset: 'ball', position: [0, 0.5], linearVelocity: [0, Math.sqrt(8)] },
      ],
    };
    const mg = exportFmi3ModelExchange(grazing, {
      modelIdentifier: 'Graze',
      ports: [{ name: 'b', body: 'b' }],
    });
    const hg = startFmi3ModelExchange(mg.description, mg.instantiate(), { maxStep: 0.005 });
    const tReturn = (2 * Math.sqrt(8)) / 10;
    hg.advance(tReturn);
    expect(hg.real('b.pos.y')).toBeCloseTo(0.5, 6);
    expect(hg.real('b.pos_dt.y')).toBeCloseTo(-Math.sqrt(8), 6);
    hg.terminate();

    // 2. Elastic 3D head-on sphere-sphere collision (m1 = 1, v1 = 4; m2 = 3, v2 = 0 -> v1' = -2, v2' = +2)
    const impact: Scenario = {
      version: 1,
      world: { dims: 3, gravity: [0, 0, 0], solver: { restitutionThreshold: 0 } },
      assets: [
        {
          id: 's1',
          body: { type: 'dynamic', mass: 1, inertia: [0.1, 0.1, 0.1] },
          colliders: [
            {
              shape: { type: 'sphere', radius: 0.25 },
              density: 1,
              contributesMass: false,
              restitution: 1,
              friction: 0,
              combine: { restitution: 'max' },
            },
          ],
        },
        {
          id: 's2',
          body: { type: 'dynamic', mass: 3, inertia: [0.3, 0.3, 0.3] },
          colliders: [
            {
              shape: { type: 'sphere', radius: 0.25 },
              density: 1,
              contributesMass: false,
              restitution: 1,
              friction: 0,
              combine: { restitution: 'max' },
            },
          ],
        },
      ],
      instances: [
        { id: 'a', asset: 's1', position: [-1, 0, 0], linearVelocity: [4, 0, 0] },
        { id: 'b', asset: 's2', position: [0, 0, 0], linearVelocity: [0, 0, 0] },
      ],
    };
    const mi = exportFmi3ModelExchange(impact, {
      modelIdentifier: 'Spheres',
      ports: [
        { name: 'a', body: 'a' },
        { name: 'b', body: 'b' },
      ],
    });
    const hi = startFmi3ModelExchange(mi.description, mi.instantiate(), { maxStep: 0.005 });
    hi.advance(0.25); // impact occurs at t = (1 - 0.5)/4 = 0.125 s
    expect(hi.real('a.pos_dt.x')).toBeCloseTo(-2, 8);
    expect(hi.real('b.pos_dt.x')).toBeCloseTo(2, 8);
    expect(hi.real('a.pos.x')).toBeCloseTo(-0.5 - 2 * 0.125, 7);
    expect(hi.real('b.pos.x')).toBeCloseTo(0 + 2 * 0.125, 7);
    hi.terminate();
  });

  it('resolves Coulomb sliding-to-sticking, breakaway, and rolling without slipping on an incline', () => {
    // 1. Sliding block on 2D floor (mu = 0.2, v0 = 2 m/s, g = 10 -> stops at t = 1.0 s, x = 1.0 m)
    const mu = 0.2;
    const slide: Scenario = {
      version: 1,
      world: { dims: 2, gravity: [0, -10] },
      assets: [
        {
          id: 'floor',
          body: { type: 'static' },
          colliders: [
            {
              shape: { type: 'halfSpace2d', normal: [0, 1] },
              density: 1,
              friction: mu,
              restitution: 0,
              combine: { friction: 'average' },
            },
          ],
        },
        {
          id: 'block',
          body: { type: 'dynamic', mass: 1, inertia: [1] },
          axisLocks: { rotation: true },
          colliders: [
            {
              shape: { type: 'circle', radius: 0.5 },
              density: 1,
              contributesMass: false,
              friction: mu,
              restitution: 0,
              combine: { friction: 'average' },
            },
          ],
        },
      ],
      instances: [
        { id: 'ground', asset: 'floor', position: [0, 0] },
        { id: 'b', asset: 'block', position: [0, 0.5], linearVelocity: [2, 0] },
      ],
    };
    const ms = exportFmi3ModelExchange(slide, {
      modelIdentifier: 'Slide',
      ports: [{ name: 'b', body: 'b', loads: true }],
    });
    const hs = startFmi3ModelExchange(ms.description, ms.instantiate(), { maxStep: 0.01 });
    hs.advance(1.2);
    expect(hs.real('b.pos.x')).toBeCloseTo(1.0, 6);
    expect(hs.real('b.pos_dt.x')).toBeCloseTo(0, 7);
    // Push below static friction limit (F = 1.5 < mu*m*g = 2.0 N) -> stays stuck
    hs.advance(0.2, { 'b.force.x': 1.5 });
    expect(hs.real('b.pos.x')).toBeCloseTo(1.0, 6);
    expect(hs.real('b.pos_dt.x')).toBeCloseTo(0, 7);
    // Push above static friction limit (F = 5.0 > 2.0 N -> a = 3.0 m/s^2) -> breaks away!
    hs.advance(0.2, { 'b.force.x': 5.0 });
    expect(hs.real('b.pos_dt.x')).toBeCloseTo(3.0 * 0.2, 6);
    expect(hs.real('b.pos.x')).toBeCloseTo(1.0 + 0.5 * 3.0 * 0.04, 6);
    hs.terminate();

    // 2. 3D solid sphere rolling without slipping down a 15 deg incline (I = 2/5 m R^2 -> a = 5/7 g sin(alpha))
    const alpha = (15 * Math.PI) / 180;
    const R = 0.2;
    const mass = 2;
    const I = 0.4 * mass * R * R;
    const nIncline = [Math.sin(alpha), Math.cos(alpha), 0];
    const tDown = [Math.cos(alpha), -Math.sin(alpha), 0];
    const roll: Scenario = {
      version: 1,
      world: { dims: 3, gravity: [0, -10, 0] },
      assets: [
        {
          id: 'ramp',
          body: { type: 'static' },
          colliders: [
            {
              shape: { type: 'halfSpace', normal: nIncline },
              density: 1,
              friction: 0.5,
              restitution: 0,
              combine: { friction: 'average' },
            },
          ],
        },
        {
          id: 'ball',
          body: { type: 'dynamic', mass, inertia: [I, I, I] },
          colliders: [
            {
              shape: { type: 'sphere', radius: R },
              density: 1,
              contributesMass: false,
              friction: 0.5,
              restitution: 0,
              combine: { friction: 'average' },
            },
          ],
        },
      ],
      instances: [
        { id: 'ramp', asset: 'ramp', position: [0, 0, 0] },
        { id: 'ball', asset: 'ball', position: [R * nIncline[0]!, R * nIncline[1]!, 0] },
      ],
    };
    const mr = exportFmi3ModelExchange(roll, {
      modelIdentifier: 'Roll3D',
      ports: [{ name: 'ball', body: 'ball' }],
    });
    const hr = startFmi3ModelExchange(mr.description, mr.instantiate(), { maxStep: 0.005 });
    const dt = 0.4;
    hr.advance(dt);
    const aRoll = (5 / 7) * 10 * Math.sin(alpha);
    const vx = hr.real('ball.pos_dt.x');
    const vy = hr.real('ball.pos_dt.y');
    const vAlong = vx * tDown[0]! + vy * tDown[1]!;
    const vNormal = vx * nIncline[0]! + vy * nIncline[1]!;
    expect(vAlong).toBeCloseTo(aRoll * dt, 6);
    expect(vNormal).toBeCloseTo(0, 7);
    hr.terminate();
  });

  it('handles polyhedral multi-point landing, axis locks, bilateral joints, stops, inelastic ropes, and coupled hammer impact', () => {
    // 1. Flat 2D box landing on floor and resting stably (needsCompletedStep = true)
    const boxDrop: Scenario = {
      version: 1,
      world: { dims: 2, gravity: [0, -10] },
      assets: [
        {
          id: 'floor',
          body: { type: 'static' },
          colliders: [
            {
              shape: { type: 'halfSpace2d', normal: [0, 1] },
              density: 1,
              friction: 0.4,
              restitution: 0,
            },
          ],
        },
        {
          id: 'box',
          body: { type: 'dynamic', mass: 2, inertia: [1 / 3] },
          colliders: [
            {
              shape: { type: 'rectangle', halfExtents: [0.5, 0.5] },
              density: 1,
              friction: 0.4,
              restitution: 0,
            },
          ],
        },
      ],
      instances: [
        { id: 'ground', asset: 'floor', position: [0, 0] },
        { id: 'crate', asset: 'box', position: [0, 1.0] },
      ],
    };
    const mb = exportFmi3ModelExchange(boxDrop, {
      modelIdentifier: 'FlatBox',
      ports: [{ name: 'crate', body: 'crate' }],
    });
    const hb = startFmi3ModelExchange(mb.description, mb.instantiate(), { maxStep: 0.005 });
    hb.advance(0.6);
    expect(hb.real('crate.pos.y')).toBeCloseTo(0.5, 6);
    expect(hb.real('crate.pos_dt.y')).toBeCloseTo(0, 6);
    hb.terminate();

    // 2. 3D partial rotation lock under 3D torque
    const locked3D: Scenario = {
      version: 1,
      world: { dims: 3, gravity: [0, 0, 0] },
      assets: [
        {
          id: 'b',
          body: { type: 'dynamic', mass: 2, inertia: [2, 3, 4] },
          axisLocks: { translation: [true, false, true], rotation: [true, true, false] },
        },
      ],
      instances: [{ id: 'p', asset: 'b' }],
    };
    const ml = exportFmi3ModelExchange(locked3D, {
      modelIdentifier: 'Lock3D',
      ports: [{ name: 'p', body: 'p', loads: true }],
    });
    const hl = startFmi3ModelExchange(ml.description, ml.instantiate(), { maxStep: 0.01 });
    hl.advance(0.1, {
      'p.force.x': 10,
      'p.force.y': 6,
      'p.force.z': -8,
      'p.torque.x': 12,
      'p.torque.y': -9,
      'p.torque.z': 8,
    });
    expect(hl.real('p.pos_dt.x')).toBeCloseTo(0, 12);
    expect(hl.real('p.pos_dt.y')).toBeCloseTo(0.3, 12);
    expect(hl.real('p.pos_dt.z')).toBeCloseTo(0, 12);
    expect(hl.real('p.rot_dt.e1')).toBeCloseTo(0, 12);
    expect(hl.real('p.rot_dt.e2')).toBeCloseTo(0, 12);
    expect(hl.real('p.rot_dt.e3')).toBeGreaterThan(0);
    hl.terminate();

    // 3. Prismatic slider with limits [-0.2, 0.2] under alternating FMI input force
    const slider: Scenario = {
      version: 1,
      world: { dims: 2, gravity: [0, 0] },
      assets: [
        { id: 'base', body: { type: 'static' } },
        { id: 'cart', body: { type: 'dynamic', mass: 1, inertia: [1] } },
      ],
      instances: [
        { id: 'ground', asset: 'base', position: [0, 0] },
        { id: 'cart', asset: 'cart', position: [0, 0] },
      ],
      joints: [
        {
          id: 'rail',
          type: 'prismatic',
          bodyA: 'ground',
          bodyB: 'cart',
          anchorA: [0, 0],
          anchorB: [0, 0],
          axis: [1, 0],
          limits: [-0.2, 0.2],
        },
      ],
    };
    const mp = exportFmi3ModelExchange(slider, {
      modelIdentifier: 'SliderStop',
      ports: [{ name: 'cart', body: 'cart', loads: true }],
    });
    expect(mp.description.eventIndicators).toBe(2);
    const hp = startFmi3ModelExchange(mp.description, mp.instantiate(), { maxStep: 0.005 });
    hp.advance(0.5, { 'cart.force.x': 4 }); // hits x = 0.2 at t = sqrt(2*0.2/4) = 0.316 s, holds at 0.2
    expect(hp.real('cart.pos.x')).toBeCloseTo(0.2, 6);
    expect(hp.real('cart.pos_dt.x')).toBeCloseTo(0, 6);
    // Reverse force -> immediately releases from upper stop!
    hp.advance(0.1, { 'cart.force.x': -4 });
    expect(hp.real('cart.pos.x')).toBeCloseTo(0.2 - 0.5 * 4 * 0.01, 6);
    expect(hp.real('cart.pos_dt.x')).toBeCloseTo(-0.4, 6);
    hp.terminate();

    // 4. Inelastic rope: free fall -> taut jerk at t = sqrt(2*L/g) -> held at y = -L
    const ropeScene: Scenario = {
      version: 1,
      world: { dims: 2, gravity: [0, -10] },
      assets: [
        { id: 'anchor', body: { type: 'static' } },
        { id: 'bob', body: { type: 'dynamic', mass: 1, inertia: [1] } },
      ],
      instances: [
        { id: 'top', asset: 'anchor', position: [0, 0] },
        { id: 'bob', asset: 'bob', position: [0, 0] },
      ],
      joints: [
        {
          id: 'tether',
          type: 'rope',
          bodyA: 'top',
          bodyB: 'bob',
          anchorA: [0, 0],
          anchorB: [0, 0],
          maxLength: 0.5,
        },
      ],
    };
    const mRope = exportFmi3ModelExchange(ropeScene, {
      modelIdentifier: 'RopeDrop',
      ports: [{ name: 'bob', body: 'bob', loads: true }],
    });
    const hRope = startFmi3ModelExchange(mRope.description, mRope.instantiate(), {
      maxStep: 0.005,
    });
    hRope.advance(0.5); // hits y = -0.5 at t = sqrt(0.1) ≈ 0.316 s, arrested & held taut
    expect(hRope.real('bob.pos.y')).toBeCloseTo(-0.5, 6);
    expect(hRope.real('bob.pos_dt.y')).toBeCloseTo(0, 6);
    // Pull upward -> goes slack cleanly
    hRope.advance(0.1, { 'bob.force.y': 20 });
    expect(hRope.real('bob.pos.y')).toBeCloseTo(-0.5 + 0.5 * 10 * 0.01, 6);
    hRope.terminate();

    // 5. Simultaneous bilateral hinge + floor elastic bounce (reduced pivot inertia)
    const hammer: Scenario = {
      version: 1,
      world: { dims: 2, gravity: [0, -10], solver: { restitutionThreshold: 0 } },
      assets: [
        {
          id: 'floor',
          body: { type: 'static' },
          colliders: [
            {
              shape: { type: 'halfSpace2d', normal: [0, 1] },
              density: 1,
              restitution: 1,
              friction: 0,
              combine: { restitution: 'max' },
            },
          ],
        },
        {
          id: 'arm',
          body: { type: 'dynamic', mass: 1, inertia: [1] },
          colliders: [
            {
              shape: { type: 'circle', radius: 0.1 },
              density: 1,
              contributesMass: false,
              restitution: 1,
              friction: 0,
              combine: { restitution: 'max' },
            },
          ],
        },
      ],
      instances: [
        { id: 'ground', asset: 'floor', position: [0, 0] },
        { id: 'head', asset: 'arm', position: [1, 0.5] },
      ],
      joints: [
        {
          id: 'pivot',
          type: 'revolute',
          bodyA: 'ground',
          bodyB: 'head',
          anchorA: [0, 0.5],
          anchorB: [0, 0.5],
          collideConnected: true,
        },
      ],
    };
    const mh = exportFmi3ModelExchange(hammer, {
      modelIdentifier: 'Hammer',
      ports: [{ name: 'head', body: 'head' }],
    });
    const hh = startFmi3ModelExchange(mh.description, mh.instantiate(), { maxStep: 0.002 });
    hh.advance(0.6); // swings down, hits floor at y = 0.1, bounces back while pivot radius stays 1.0 m
    const hx = hh.real('head.pos.x');
    const hy = hh.real('head.pos.y');
    expect(Math.hypot(hx, hy - 0.5)).toBeCloseTo(1.0, 5);
    expect(hy).toBeGreaterThan(0.15); // bounced up cleanly!
    hh.terminate();
  });

  it('supports reduced multibody scalar link limits and atomic checkpoint rollback across events', () => {
    // 1. Reduced pendulum with limits [-0.2, 0.2]
    const reducedStop: Scenario = {
      version: 1,
      world: { dims: 3, gravity: [0, -10, 0] },
      assets: [],
      instances: [],
      reduced: {
        mechanisms: [
          {
            id: 'arm',
            model: {
              links: [
                {
                  id: 'pend',
                  type: 'revolute',
                  mass: 1,
                  inertia: [1, 1, 1],
                  center: [0, -1, 0],
                  coordinate: 0.1,
                  speed: 0,
                  limits: [-0.2, 0.2],
                },
              ],
            },
          },
        ],
      },
    };
    const mr = exportFmi3ModelExchange(reducedStop, {
      modelIdentifier: 'RedStop',
      ports: [{ name: 'pend', mechanism: 'arm', link: 'pend', loads: true }],
    });
    expect(mr.description.eventIndicators).toBe(2);
    const ur = mr.instantiate();
    const hr = startFmi3ModelExchange(mr.description, ur, { maxStep: 0.005 });
    // Apply positive torque to push into upper stop +0.2 rad
    hr.advance(0.5, { 'pend.torque.z': 5 });
    expect(ur.getContinuousStates()[0]).toBeCloseTo(0.2, 6);
    expect(ur.getContinuousStates()[1]).toBeCloseTo(0, 6);
    // Reverse torque -> releases cleanly from upper stop
    hr.advance(0.1, { 'pend.torque.z': -5 });
    expect(ur.getContinuousStates()[0]).toBeLessThan(0.19);
    hr.terminate();

    // 2. Checkpoint rollback across bounce + reset + corrupted state rejection
    const bounce: Scenario = {
      version: 1,
      world: { dims: 2, gravity: [0, -10] },
      assets: [
        {
          id: 'floor',
          body: { type: 'static' },
          colliders: [
            {
              shape: { type: 'halfSpace2d', normal: [0, 1] },
              density: 1,
              friction: 0.2,
              restitution: 0.5,
            },
          ],
        },
        {
          id: 'ball',
          body: { type: 'dynamic', mass: 1, inertia: [0.05] },
          colliders: [
            { shape: { type: 'circle', radius: 0.1 }, density: 1, friction: 0.2, restitution: 0.5 },
          ],
        },
      ],
      instances: [
        { id: 'ground', asset: 'floor', position: [0, 0] },
        { id: 'b', asset: 'ball', position: [0, 0.6], linearVelocity: [1, 0] },
      ],
    };
    const mb = exportFmi3ModelExchange(bounce, {
      modelIdentifier: 'SnapEvent',
      ports: [{ name: 'b', body: 'b' }],
    });
    const inst = mb.instantiate();
    const s = startFmi3ModelExchange(mb.description, inst, { maxStep: 0.005 });
    s.advance(0.2);
    const snap = s.snapshot();
    s.advance(0.8); // crosses multiple impacts and sliding friction
    const endState = inst.getFmuState!();
    const endX = s.real('b.pos.x');
    const endY = s.real('b.pos.y');

    // Corrupted discrete mode flag byte or non-finite slipDir must fail atomically without mutating live state
    const badFlag = endState.slice();
    badFlag[badFlag.length - 25] = 250;
    expect(() => inst.setFmuState!(badFlag)).toThrow();
    expect(inst.getFmuState!()).toEqual(endState);

    const badSlip = endState.slice();
    badSlip[badSlip.length - 1] = 0xff;
    badSlip[badSlip.length - 2] = 0xff;
    expect(() => inst.setFmuState!(badSlip)).toThrow();
    expect(inst.getFmuState!()).toEqual(endState);

    // Restoring pre-impact snapshot replays bit-identically
    s.restore(snap);
    s.advance(0.8);
    expect(inst.getFmuState!()).toEqual(endState);
    expect(s.real('b.pos.x')).toBe(endX);
    expect(s.real('b.pos.y')).toBe(endY);

    // Reset replays bit-identically from t = 0 with the same communication schedule
    s.terminate();
    inst.reset();
    const s2 = startFmi3ModelExchange(mb.description, inst, { maxStep: 0.005 });
    s2.advance(0.2);
    s2.advance(0.8);
    expect(inst.getFmuState!()).toEqual(endState);
    s2.terminate();
  });
  it('does not keep body port loads in the exported model when reduced stops handle an event', () => {
    const scenario: Scenario = {
      version: 1,
      world: { dims: 3, gravity: [0, 0, 0] },
      assets: [{ id: 'mass', body: { type: 'dynamic', mass: 2, inertia: [1, 1, 1] } }],
      instances: [{ id: 'b', asset: 'mass' }],
      reduced: {
        mechanisms: [
          {
            id: 'arm',
            model: {
              links: [
                {
                  id: 'pend',
                  type: 'revolute',
                  mass: 1,
                  inertia: [1, 1, 1],
                  coordinate: 0.1,
                  limits: [-0.2, 0.2],
                },
              ],
            },
          },
        ],
      },
    };
    const model = exportFmi3ModelExchange(scenario, {
      modelIdentifier: 'BodyAndStop',
      ports: [{ name: 'b', body: 'b', loads: true }],
    });
    const reference = (name: string) =>
      Uint32Array.of(model.description.variables.find((v) => v.name === name)!.reference);
    const start = () => {
      const unit = model.instantiate();
      unit.enterInitializationMode(undefined, 0, undefined);
      unit.exitInitializationMode();
      return unit;
    };
    const loaded = start();
    loaded.setFloat64(reference('b.force.x'), Float64Array.of(4));
    for (let i = 0; i < 3; i++) {
      loaded.updateDiscreteStates();
      expect(loaded.getFloat64(reference('rate1.vx'))[0]).toBe(2);
    }
    const unloaded = start();
    expect(unloaded.getFloat64(reference('rate1.vx'))[0]).toBe(0);
  });

  it('updates events of contacts and rigid joints when a port sits on a mechanism link', () => {
    const model = exportFmi3ModelExchange(
      {
        version: 1,
        world: { dims: 3, gravity: [0, -10, 0] },
        assets: [
          {
            id: 'floor',
            body: { type: 'static' },
            colliders: [{ shape: { type: 'halfSpace', normal: [0, 1, 0] }, density: 1 }],
          },
          {
            id: 'ball',
            body: { type: 'dynamic', mass: 1, inertia: [0.1, 0.1, 0.1] },
            colliders: [{ shape: { type: 'sphere', radius: 0.5 }, density: 1 }],
          },
        ],
        instances: [
          { id: 'ground', asset: 'floor' },
          { id: 'b', asset: 'ball', position: [0, 0.5, 0] },
        ],
        reduced: {
          mechanisms: [
            {
              id: 'arm',
              model: {
                links: [{ id: 'pend', type: 'revolute', mass: 1, inertia: [1, 1, 1] }],
              },
            },
          ],
        },
      },
      {
        modelIdentifier: 'LinkPort',
        ports: [
          { name: 'tip', mechanism: 'arm', link: 'pend', loads: true },
          { name: 'b', body: 'b', loads: true },
        ],
      }
    );
    const unit = model.instantiate();
    unit.enterInitializationMode(undefined, 0, undefined);
    unit.exitInitializationMode();
    const reference = (name: string) =>
      Uint32Array.of(model.description.variables.find((v) => v.name === name)!.reference);
    const vertical = () => unit.getFloat64(reference('rate1.vy'))[0]!;
    unit.setFloat64(reference('tip.torque.z'), Float64Array.of(3));
    unit.updateDiscreteStates();
    // The ball rests: the contact cancels its weight.
    expect(Math.abs(vertical())).toBeLessThan(1e-9);
    // The body port still reaches the event update: 25 N up lifts the ball off.
    // Its mass comes from the collider density of 1.
    unit.setFloat64(reference('b.force.y'), Float64Array.of(25));
    unit.updateDiscreteStates();
    expect(vertical()).toBeCloseTo(25 / ((4 / 3) * Math.PI * 0.5 ** 3) - 10, 9);
  });

  const pair = (joint: object | undefined, collider: object = {}): Scenario =>
    ({
      version: 1,
      world: { dims: 3, gravity: [0, 0, 0] },
      assets: [
        {
          id: 'floor',
          body: { type: 'static' },
          colliders: [{ shape: { type: 'halfSpace', normal: [0, 1, 0] }, density: 1, ...collider }],
        },
        {
          id: 'ball',
          body: { type: 'dynamic', mass: 1, inertia: [0.1, 0.1, 0.1] },
          colliders: [{ shape: { type: 'sphere', radius: 0.5 }, density: 1, restitution: 0.8 }],
        },
      ],
      instances: [
        { id: 'ground', asset: 'floor' },
        { id: 'b', asset: 'ball', position: [0, 2, 0], linearVelocity: [0, -5, 0] },
      ],
      ...(joint && {
        joints: [
          {
            id: 'j',
            bodyA: 'ground',
            bodyB: 'b',
            anchorA: [0, 2, 0],
            anchorB: [0, 2, 0],
            ...joint,
          },
        ],
      }),
    }) as unknown as Scenario;
  const emit = (scenario: Scenario) =>
    exportFmi3ModelExchange(scenario, {
      modelIdentifier: 'Opt',
      ports: [{ name: 'b', body: 'b' }],
    });

  it('refuses joint and collider options that the exported equations omit', () => {
    const axis = [0, 1, 0];
    const servo = { motorTarget: 0.1, motorStiffness: 10, motorDamping: 1 };
    for (const [joint, message] of [
      [{ type: 'prismatic', axis, hertz: 2, dampingRatio: 0.5 }, 'axisSpring'],
      [{ type: 'hinge', axis, hertz: 2, dampingRatio: 0.5 }, 'axisSpring'],
      [{ type: 'cylindrical', axis, angularHertz: 2, angularDampingRatio: 1 }, 'rotary.spring'],
      [
        {
          type: 'cylindrical',
          axis,
          angularMotorTarget: 0.1,
          angularMotorStiffness: 10,
          angularMotorDamping: 1,
          maxMotorTorque: 5,
        },
        'rotary.servo',
      ],
      [{ type: 'screw', axis, pitch: 0.1, limits: [-1, 1] }, 'limits'],
      [{ type: 'hinge', axis, continuousAngle: true, limits: [-9, 9] }, 'continuousAngle'],
      [{ type: 'prismatic', axis, motorSpeed: 1, maxMotorForce: 5 }, 'motor'],
      [
        {
          type: 'spring',
          anchorA: [0, 4, 0],
          restLength: 1,
          stiffness: 5,
          damping: 0,
          springModel: 'acceleration',
        },
        'springModel',
      ],
    ] as const)
      expect(() => emit(pair(joint))).toThrow(message);
    for (const [collider, message] of [
      [{ surfaceVelocity: [1, 0, 0] }, 'surfaceVelocity'],
      [{ rollingResistance: 0.1 }, 'rollingResistance'],
      [{ rollingFriction: 0.1 }, 'rollingFriction'],
      [{ spinningFriction: 0.1 }, 'spinningFriction'],
      [{ contactSkin: 0.01 }, 'contactSkin'],
    ] as const)
      expect(() => emit(pair(undefined, collider))).toThrow(message);
    // Modeled options and inert values still export.
    emit(pair({ type: 'prismatic', axis, maxMotorForce: 50, ...servo }));
    emit(pair(undefined, { surfaceVelocity: [0, 0, 0], rollingResistance: 0 }));
  });

  it('resolves the material rule of one collider like the solver', () => {
    // 'min' on the floor overrides the default 'max' rule, so 0.8 on the ball must not bounce it.
    const model = emit(pair(undefined, { restitution: 0, combine: { restitution: 'min' } }));
    const s = startFmi3ModelExchange(model.description, model.instantiate(), { maxStep: 0.01 });
    s.advance(2);
    expect(s.real('b.pos.y')).toBeCloseTo(0.5, 9);
    s.terminate();
  });

  it('limits the friction impulse of a 3D impact to the Coulomb cone in every direction', () => {
    const mu = 0.1;
    for (const heading of [0, 0.3, Math.PI / 4, 1.9, 4]) {
      const direction = [Math.cos(heading), Math.sin(heading)];
      const scenario: Scenario = {
        version: 1,
        world: { dims: 3, gravity: [0, 0, 0] },
        assets: [
          {
            id: 'floor',
            body: { type: 'static' },
            colliders: [
              { shape: { type: 'halfSpace', normal: [0, 1, 0] }, density: 1, friction: mu },
            ],
          },
          {
            id: 'ball',
            body: { type: 'dynamic', mass: 2, inertia: [1, 1, 1] },
            axisLocks: { rotation: true },
            colliders: [
              {
                shape: { type: 'sphere', radius: 0.5 },
                density: 1,
                contributesMass: false,
                friction: mu,
              },
            ],
          },
        ],
        instances: [
          { id: 'ground', asset: 'floor', position: [0, 0, 0] },
          {
            id: 'b',
            asset: 'ball',
            position: [0, 1, 0],
            linearVelocity: [4 * direction[0]!, -1, 4 * direction[1]!],
          },
        ],
      };
      const model = exportFmi3ModelExchange(scenario, {
        modelIdentifier: 'Cone',
        ports: [{ name: 'b', body: 'b' }],
      });
      const s = startFmi3ModelExchange(model.description, model.instantiate(), { maxStep: 0.01 });
      s.advance(1);
      // The normal impulse removes 1 m/s, so friction removes mu x 1 m/s against the motion.
      expect(s.real('b.pos_dt.y')).toBeCloseTo(0, 9);
      expect(s.real('b.pos_dt.x')).toBeCloseTo((4 - mu) * direction[0]!, 8);
      expect(s.real('b.pos_dt.z')).toBeCloseTo((4 - mu) * direction[1]!, 8);
      s.terminate();
    }
  });

  it('does not move a body along a locked axis when the host sets a velocity there', () => {
    const scenario: Scenario = {
      version: 1,
      world: { dims: 3, gravity: [0, 0, 0] },
      assets: [
        {
          id: 'box',
          body: { type: 'dynamic', mass: 1, inertia: [1, 1, 1] },
          axisLocks: { translation: [true, false, false], rotation: [true, true, false] },
        },
      ],
      instances: [{ id: 'b', asset: 'box', position: [0, 0, 0] }],
    };
    const model = exportFmi3ModelExchange(scenario, {
      modelIdentifier: 'Locks',
      ports: [{ name: 'b', body: 'b' }],
    });
    const fmu = model.instantiate();
    fmu.enterInitializationMode(undefined, 0, undefined);
    fmu.exitInitializationMode();
    fmu.enterContinuousTimeMode();
    // Position 3, quaternion 4, linear velocity 3, angular velocity 3.
    fmu.setContinuousStates(new Float64Array([0, 0, 0, 1, 0, 0, 0, 3, 2, 1, 5, 4, 6]));
    const rates = fmu.getContinuousStateDerivatives(13);
    expect(Array.from(rates.slice(0, 7), (v) => v + 0)).toEqual([0, 2, 1, 0, 0, 0, 3]);
  });

  const ground = (body: object = {}, collider: object = {}) => ({
    id: 'floor',
    body: { type: 'static', ...body },
    colliders: [
      { shape: { type: 'halfSpace', normal: [0, 1, 0] }, density: 1, friction: 0, ...collider },
    ],
  });
  const solid = (shape: object, friction = 0) => ({
    id: 'solid',
    body: { type: 'dynamic', mass: 1, inertia: [0.1, 0.1, 0.1] },
    colliders: [{ shape, density: 1, contributesMass: false, friction }],
  });
  const launch = (
    assets: object[],
    instances: object[],
    joints: object[] = [],
    gravity = [0, -10, 0],
    solver = {}
  ) => {
    const scenario = { version: 1, world: { dims: 3, gravity, solver }, assets, instances, joints };
    const model = exportFmi3ModelExchange(scenario as unknown as Scenario, {
      modelIdentifier: 'Rigid',
      ports: [{ name: 'b', body: 'b', loads: true }],
    });
    const unit = model.instantiate();
    const host = startFmi3ModelExchange(model.description, unit, { maxStep: 0.005 });
    /** Rates of the last body: velocity at 7, angular velocity at 10. */
    const rates = () => unit.getContinuousStateDerivatives().slice(-13);
    const states = () => unit.getContinuousStates().slice(-13);
    return { model, unit, host, rates, states };
  };
  const frame = { id: 'frame', body: { type: 'static' } };
  const free = { id: 'solid', body: { type: 'dynamic', mass: 1, inertia: [0.1, 0.1, 0.1] } };

  it('measures a hinge angle like the solver when the body frames differ or the quaternion changes sign', () => {
    const quarter = Math.SQRT1_2;
    const { unit, host, states } = launch(
      [frame, free],
      [
        { id: 'base', asset: 'frame' },
        { id: 'b', asset: 'solid', rotation: [quarter, quarter, 0, 0] },
      ],
      [
        {
          id: 'hinge',
          type: 'hinge',
          bodyA: 'base',
          bodyB: 'b',
          anchorA: [0, 0, 0],
          anchorB: [0, 0, 0],
          axis: [0, 0, 1],
          limits: [-0.2, 0.3],
        },
      ],
      [0, 0, 0]
    );
    host.advance(1, { 'b.torque.z': 1 });
    // The body stops at 0.3 rad about Z after the quarter turn about X.
    expect(states()[3]).toBeCloseTo(Math.cos(0.15) * quarter, 8);
    expect(states()[6]).toBeCloseTo(Math.sin(0.15) * quarter, 8);
    expect(states()[12]).toBeCloseTo(0, 8);
    host.advance(0.05, { 'b.torque.z': -1 });
    const gaps = unit.getEventIndicators();
    const mirrored = unit.getContinuousStates();
    for (let k = 3; k < 7; k++) mirrored[k]! *= -1;
    unit.setContinuousStates(mirrored);
    unit.getEventIndicators().forEach((gap, k) => expect(gap).toBeCloseTo(gaps[k]!, 12));
    expect(gaps[0]! + gaps[1]!).toBeCloseTo(0.5, 12);
  });

  it('ignores the joints and colliders of a disabled static body', () => {
    const { model, host } = launch(
      [ground({ enabled: false }), solid({ type: 'sphere', radius: 0.5 })],
      [
        { id: 'ground', asset: 'floor' },
        { id: 'b', asset: 'solid', position: [0, 2, 0] },
      ],
      [
        {
          id: 'weld',
          type: 'fixed',
          bodyA: 'ground',
          bodyB: 'b',
          anchorA: [0, 2, 0],
          anchorB: [0, 2, 0],
          collideConnected: true,
        },
      ]
    );
    expect(model.description.eventIndicators).toBe(0);
    host.advance(1);
    expect(host.real('b.pos.y')).toBeCloseTo(-3, 8);
  });

  it('keeps the anchors of a zero-length distance joint together', () => {
    const { host } = launch(
      [frame, free],
      [
        { id: 'base', asset: 'frame' },
        { id: 'b', asset: 'solid', position: [1, 0, 0], linearVelocity: [0, 0, 2] },
      ],
      [
        {
          id: 'pin',
          type: 'distance',
          bodyA: 'base',
          bodyB: 'b',
          anchorA: [0, 0, 0],
          anchorB: [0, 0, 0],
          restLength: 0,
        },
      ]
    );
    host.advance(0.5);
    const p = ['x', 'y', 'z'].map((k) => host.real('b.pos.' + k));
    expect(Math.hypot(...p)).toBeCloseTo(1, 6);
    expect(p[1]!).toBeLessThan(-0.1);
  });

  it('holds a joint with equal limits in both directions without events', () => {
    const scenario = {
      version: 1,
      world: { dims: 3, gravity: [0, 0, 0] },
      assets: [],
      instances: [],
      reduced: {
        mechanisms: [
          {
            id: 'arm',
            model: {
              links: [
                {
                  id: 'pend',
                  type: 'revolute',
                  mass: 1,
                  inertia: [1, 1, 1],
                  coordinate: 0.1,
                  speed: 2,
                  limits: [0.1, 0.1],
                },
              ],
            },
          },
        ],
      },
    } as unknown as Scenario;
    const model = exportFmi3ModelExchange(scenario, {
      modelIdentifier: 'Held',
      ports: [{ name: 'pend', mechanism: 'arm', link: 'pend', loads: true }],
    });
    const unit = model.instantiate();
    const reduced = startFmi3ModelExchange(model.description, unit, { maxStep: 0.01 });
    const rigid = launch(
      [frame, free],
      [
        { id: 'base', asset: 'frame' },
        { id: 'b', asset: 'solid', linearVelocity: [2, 0, 0] },
      ],
      [
        {
          id: 'rail',
          type: 'prismatic',
          bodyA: 'base',
          bodyB: 'b',
          anchorA: [0, 0, 0],
          anchorB: [0, 0, 0],
          axis: [1, 0, 0],
          limits: [0, 0],
        },
      ],
      [0, 0, 0]
    );
    expect(rigid.model.description.eventIndicators).toBe(0);
    for (const load of [3, -3, 0]) {
      reduced.advance(0.1, { 'pend.torque.z': load });
      expect(unit.getContinuousStates()[0]).toBeCloseTo(0.1, 12);
      expect(unit.getContinuousStates()[1]).toBeCloseTo(0, 12);
      rigid.host.advance(0.1, { 'b.force.x': load });
      expect(rigid.host.real('b.pos.x')).toBeCloseTo(0, 12);
      expect(rigid.host.real('b.pos_dt.x')).toBeCloseTo(0, 12);
    }
  });

  it('refuses bilateral joints whose anchors start apart', () => {
    const start = (type: string, anchorA: number[], extra: object = {}) =>
      launch(
        [frame, free],
        [
          { id: 'base', asset: 'frame' },
          { id: 'b', asset: 'solid' },
        ],
        [{ id: 'j', type, bodyA: 'base', bodyB: 'b', anchorA, anchorB: [0, 0, 0], ...extra }]
      );
    const axis = [0, 1, 0];
    for (const [type, extra] of [
      ['fixed', {}],
      ['spherical', {}],
      ['hinge', { axis }],
      ['prismatic', { axis }],
      ['cylindrical', { axis }],
      ['pointOnLine', { axis }],
    ] as const) {
      expect(() => start(type, [0.1, 0, 0], extra)).toThrow('inconsistent initial ' + type);
      start(type, [0, 0, 0], extra);
    }
    for (const type of ['planar', 'pointOnPlane'])
      expect(() => start(type, [0, 0.1, 0], { axis })).toThrow('inconsistent initial ' + type);
    // Travel along a free axis is not an error.
    start('prismatic', [0, 0.1, 0], { axis });
    start('pointOnPlane', [0.1, 0, 0], { axis });
  });

  it('follows the turning normal of a moving half-space or box face', () => {
    const turn = 0.5;
    const radius = 0.5;
    // Not `as const`: TypeScript 7 then reports `halfExtents` as read-only in other test files.
    const surfaces: [shape: object, depth: number][] = [
      [{ type: 'halfSpace', normal: [0, 1, 0] }, 0],
      [{ type: 'box', halfExtents: [5, 0.5, 5] }, 0.5],
    ];
    for (const [shape, depth] of surfaces) {
      const { rates } = launch(
        [ground({ type: 'kinematic-velocity' }, { shape }), solid({ type: 'sphere', radius })],
        [
          { id: 'ground', asset: 'floor', position: [0, -depth, 0], angularVelocity: [0, 0, turn] },
          { id: 'b', asset: 'solid', position: [0, radius, 0], linearVelocity: [1, 0, 0] },
        ]
      );
      // The gap n . (c - o) keeps its value: a = 2 w u + w^2 (height above the pivot).
      expect(rates()[8]).toBeCloseTo(2 * turn + turn * turn * (radius + depth), 9);
    }
  });

  it('rolls a spinning ball straight on a floor and in a circle on a turntable', () => {
    const ball = solid({ type: 'sphere', radius: 0.5 }, 1);
    const straight = launch(
      [ground({}, { friction: 1 }), ball],
      [
        { id: 'ground', asset: 'floor' },
        {
          id: 'b',
          asset: 'solid',
          position: [0, 0.5, 0],
          linearVelocity: [1, 0, 0],
          angularVelocity: [0, 3, -2],
        },
      ]
    );
    straight.host.advance(1);
    expect(straight.host.real('b.pos.x')).toBeCloseTo(1, 8);
    expect(straight.host.real('b.pos.z')).toBeCloseTo(0, 8);

    // A uniform ball on a table with speed W turns its velocity at 2 W / 7.
    const table = 2;
    const { host } = launch(
      [ground({ type: 'kinematic-velocity' }, { friction: 1 }), ball],
      [
        { id: 'ground', asset: 'floor', angularVelocity: [0, table, 0] },
        {
          id: 'b',
          asset: 'solid',
          position: [1, 0.5, 0],
          linearVelocity: [0.3, 0, 0],
          angularVelocity: [2 * table, 0, -0.6],
        },
      ]
    );
    host.advance(1);
    const angle = (2 * table) / 7;
    expect(host.real('b.pos_dt.x')).toBeCloseTo(0.3 * Math.cos(angle), 6);
    expect(host.real('b.pos_dt.z')).toBeCloseTo(-0.3 * Math.sin(angle), 6);
  });

  it('limits the friction moment of a box that turns on a floor', () => {
    const mu = 0.5;
    const box = solid({ type: 'box', halfExtents: [0.4, 0.1, 0.3] }, mu);
    const start = (spin: number) =>
      launch(
        [ground({}, { friction: mu }), box],
        [
          { id: 'ground', asset: 'floor' },
          { id: 'b', asset: 'solid', position: [0, 0.1, 0], angularVelocity: [0, spin, 0] },
        ]
      );
    // Each corner carries a quarter of 10 N at 0.5 m, so the capacity is 0.5 x 10 x 0.5 N m.
    const capacity = mu * 10 * 0.5;
    for (const sign of [1, -1]) {
      const { host, rates, states } = start(0);
      host.advance(0.02, { 'b.torque.y': sign * (capacity - 0.1) });
      expect(states()[11]).toBeCloseTo(0, 9);
      host.advance(0.02, { 'b.torque.y': sign * (capacity + 0.1) });
      expect(rates()[11]).toBeCloseTo(sign * 1, 6);
      expect(states()[11]).toBeCloseTo(sign * 0.02, 6);
    }
    // Friction takes 25 rad/s^2 from a free spin and stops it after 0.2 s.
    const { host, states } = start(5);
    host.advance(0.1);
    expect(states()[11]).toBeCloseTo(2.5, 6);
    host.advance(0.2);
    expect(states()[11]).toBeCloseTo(0, 8);
    expect(Math.hypot(states()[0]!, states()[2]!)).toBeLessThan(1e-8);
    // A straight push keeps the limit mu N.
    const push = start(0);
    push.host.advance(0.02, { 'b.force.x': mu * 10 - 0.1 });
    expect(push.states()[7]).toBeCloseTo(0, 9);
    const force = push.model.description.variables.find((v) => v.name === 'b.force.x')!;
    push.unit.enterEventMode();
    push.unit.setFloat64(Uint32Array.of(force.reference), Float64Array.of(mu * 10 + 0.1));
    push.unit.updateDiscreteStates();
    expect(push.rates()[7]).toBeCloseTo(0.1, 9);
    const fast = start(0);
    fast.host.advance(0.1, { 'b.force.x': 15 });
    expect(fast.states()[7]).toBeCloseTo(1, 6);
  });

  it('refuses a restored slip direction that does not have unit length', () => {
    const { unit } = launch(
      [ground({}, { friction: 0.5 }), solid({ type: 'sphere', radius: 0.5 }, 0.5)],
      [
        { id: 'ground', asset: 'floor' },
        { id: 'b', asset: 'solid', position: [0, 0.5, 0], linearVelocity: [1, 0, 0] },
      ]
    );
    const saved = unit.getFmuState!();
    unit.setFmuState!(saved);
    for (const first of [0, 2, Number.NaN]) {
      const broken = saved.slice();
      // The slip of the only contact fills the last 32 bytes.
      broken.fill(0, broken.length - 32);
      new DataView(broken.buffer).setFloat64(broken.length - 32, first, true);
      expect(() => unit.setFmuState!(broken)).toThrow('unit length');
    }
  });

  it('ignores a velocity on a locked axis in joint loads, markers and indicators', () => {
    const { model, unit, rates } = launch(
      [frame, { ...free, axisLocks: { translation: [true, false, false] } }],
      [
        { id: 'base', asset: 'frame' },
        { id: 'b', asset: 'solid', position: [1, 1, 0] },
      ],
      [
        {
          id: 'damper',
          type: 'spring',
          bodyA: 'base',
          bodyB: 'b',
          anchorA: [0, 0, 0],
          anchorB: [1, 1, 0],
          restLength: Math.SQRT2,
          stiffness: 1,
          damping: 4,
        },
      ],
      [0, 0, 0]
    );
    const state = unit.getContinuousStates();
    state[7] = 3;
    unit.setContinuousStates(state);
    expect(rates()[8]).toBeCloseTo(0, 12);
    const speed = model.description.variables.find((v) => v.name === 'b.pos_dt.x')!;
    expect(unit.getFloat64(Uint32Array.of(speed.reference))[0]).toBe(0);
  });

  it('corrects a small overlap when another body of the model has a joint', () => {
    const { states } = launch(
      [ground(), frame, solid({ type: 'sphere', radius: 0.5 }), { ...free, id: 'arm' }],
      [
        { id: 'ground', asset: 'floor' },
        { id: 'base', asset: 'frame' },
        { id: 'held', asset: 'arm', position: [5, 5, 0] },
        { id: 'b', asset: 'solid', position: [0, 0.5 - 1e-6, 0] },
      ],
      [
        {
          id: 'weld',
          type: 'fixed',
          bodyA: 'base',
          bodyB: 'held',
          anchorA: [5, 5, 0],
          anchorB: [5, 5, 0],
        },
      ]
    );
    expect(Math.abs(states()[1]! - 0.5)).toBeLessThan(1e-10);
  });

  it('removes only the contact of the pair for a filter joint', () => {
    const { model, host } = launch(
      [ground(), solid({ type: 'sphere', radius: 0.5 })],
      [
        { id: 'ground', asset: 'floor' },
        { id: 'b', asset: 'solid', position: [0, 2, 0] },
      ],
      [{ id: 'skip', type: 'filter', bodyA: 'ground', bodyB: 'b', anchorA: [0, 2, 0] }]
    );
    expect(model.description.eventIndicators).toBe(0);
    host.advance(1);
    expect(host.real('b.pos.y')).toBeCloseTo(-3, 8);
  });

  it('keeps a hinge together when its stop or a rope corrects a gap', () => {
    const hinge = {
      id: 'pin',
      type: 'hinge',
      bodyA: 'base',
      bodyB: 'b',
      anchorA: [0, 0, 0],
      anchorB: [0, 0, 0],
      axis: [0, 0, 1],
    };
    const base = { id: 'base', asset: 'frame' };
    const over = 5e-7;
    const arm = {
      id: 'b',
      asset: 'solid',
      position: [Math.cos(over), Math.sin(over), 0],
      rotation: [Math.cos(over / 2), 0, 0, Math.sin(over / 2)],
    };
    const anchor = (x: Float64Array) => {
      const angle = 2 * Math.atan2(x[6]!, x[3]!);
      return { angle, error: Math.hypot(x[0]! - Math.cos(angle), x[1]! - Math.sin(angle), x[2]!) };
    };
    // Joints measure the angle from the start, so these limits put the arm 5e-7 rad outside.
    const limits = [-1, -over];
    const stopped = launch([frame, free], [base, arm], [{ ...hinge, limits }], [0, 0, 0]);
    const turned = anchor(stopped.states());
    expect(Math.abs(turned.angle)).toBeLessThan(1e-10);
    expect(turned.error).toBeLessThan(1e-12);

    const rope = {
      id: 'rope',
      type: 'rope',
      bodyA: 'base',
      bodyB: 'b',
      anchorA: [1, -1, 0],
      anchorB: arm.position,
      maxLength: 1,
    };
    const roped = launch([frame, free], [base, arm], [hinge, rope], [0, 0, 0]);
    const pulled = anchor(roped.states());
    expect(Math.abs(pulled.angle)).toBeLessThan(1e-10);
    expect(pulled.error).toBeLessThan(1e-12);

    expect(() =>
      launch([frame, free], [base, arm], [{ ...hinge, limits: [-1, -0.1] }], [0, 0, 0])
    ).toThrow('inconsistent initial hinge');
    expect(() =>
      launch([frame, free], [base, arm], [{ ...rope, maxLength: 0.9 }], [0, 0, 0])
    ).toThrow('inconsistent initial rope');
  });

  it('refuses a contact between bodies of different dominance groups', () => {
    const ball = solid({ type: 'sphere', radius: 0.5 });
    const pair = (dominanceGroup: number) =>
      launch(
        [ball],
        [
          { id: 'a', asset: 'solid', solver: { dominanceGroup } },
          { id: 'b', asset: 'solid', position: [0, 2, 0] },
        ],
        []
      );
    expect(() => pair(1)).toThrow('dominanceGroup');
    pair(0);
  });

  it('refuses unsupported contact friction models', () => {
    const drop = (frictionModel: string, friction: number) =>
      launch(
        [solid({ type: 'sphere', radius: 0.5 }, friction)],
        [
          { id: 'a', asset: 'solid' },
          { id: 'b', asset: 'solid', position: [0, 2, 0] },
        ],
        [],
        [0, -10, 0],
        { frictionModel }
      );
    expect(() => drop('cone', 0.5)).toThrow("frictionModel 'cone'");
    expect(() => drop('compression', 0.5)).toThrow("frictionModel 'compression'");
    expect(() => drop('compression', 0)).toThrow("frictionModel 'compression'");
    drop('coulomb', 0.5);
    drop('cone', 0);
  });

  it('holds the anchors of a zero-length rope together in every direction', () => {
    const { model, host } = launch(
      [frame, free],
      [
        { id: 'base', asset: 'frame' },
        { id: 'b', asset: 'solid', linearVelocity: [3, 1, 2] },
      ],
      [
        {
          id: 'rope',
          type: 'rope',
          bodyA: 'base',
          bodyB: 'b',
          anchorA: [0, 0, 0],
          anchorB: [0, 0, 0],
          maxLength: 0,
        },
      ]
    );
    expect(model.description.eventIndicators).toBe(0);
    host.advance(0.2, { 'b.force.x': 4, 'b.force.z': -3 });
    for (const k of ['x', 'y', 'z']) expect(host.real('b.pos.' + k)).toBeCloseTo(0, 10);
  });

  it('opposes the slip that an impact leaves when the tangent directions differ in inertia', () => {
    const mu = 0.1;
    const ball = solid({ type: 'sphere', radius: 0.5 });
    const { host } = launch(
      [
        ground({}, { friction: mu }),
        {
          ...ball,
          body: { type: 'dynamic', mass: 1, inertia: [0.25, 1, 0.625] },
          colliders: [{ ...ball.colliders[0], friction: mu }],
        },
      ],
      [
        { id: 'ground', asset: 'floor' },
        { id: 'b', asset: 'solid', position: [0, 0.6, 0], linearVelocity: [4, -1, 4] },
      ],
      [],
      [0, 0, 0]
    );
    host.advance(0.2);
    const real = (name: string) => host.real('b.' + name);
    const impulse = [real('pos_dt.x') - 4, real('pos_dt.z') - 4];
    // Friction changes the spin, and both move the contact point.
    const mobility = [1 + 0.25 / 0.625, 1 + 0.25 / 0.25];
    const slip = impulse.map((j, i) => 4 + mobility[i]! * j);
    expect(Math.hypot(...impulse)).toBeCloseTo(mu, 8);
    expect(impulse[0]! * slip[1]! - impulse[1]! * slip[0]!).toBeCloseTo(0, 8);
    expect(impulse[0]! * slip[0]! + impulse[1]! * slip[1]!).toBeLessThan(0);
  });
});
