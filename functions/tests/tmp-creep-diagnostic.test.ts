// TEMPORARY DIAGNOSTIC: friction of a box at creeping speed. Remove before review.
import { it } from 'bun:test';
import { exportFmi3ModelExchange, startFmi3ModelExchange, type Scenario } from '../src/index';

it('prints the creep of a pushed box', () => {
  for (const halfExtents of [
    [0.4, 0.1, 0.3],
    [0.4, 0.4, 0.4],
  ])
    for (const shape of [
      { type: 'box', halfExtents },
      { type: 'sphere', radius: halfExtents[1] },
    ])
      for (const maxStep of [0.005, 0.0005]) {
        const scenario = {
          version: 1,
          world: { dims: 3, gravity: [0, -10, 0] },
          assets: [
            {
              id: 'floor',
              body: { type: 'static' },
              colliders: [
                { shape: { type: 'halfSpace', normal: [0, 1, 0] }, density: 1, friction: 0.5 },
              ],
            },
            {
              id: 'solid',
              body: { type: 'dynamic', mass: 1, inertia: [0.1, 0.1, 0.1] },
              axisLocks: shape.type === 'sphere' ? { rotation: true } : undefined,
              colliders: [{ shape, density: 1, contributesMass: false, friction: 0.5 }],
            },
          ],
          instances: [
            { id: 'ground', asset: 'floor' },
            { id: 'b', asset: 'solid', position: [0, halfExtents[1], 0] },
          ],
        };
        const model = exportFmi3ModelExchange(scenario as unknown as Scenario, {
          modelIdentifier: 'Creep',
          ports: [{ name: 'b', body: 'b', loads: true }],
        });
        const unit = model.instantiate();
        const host = startFmi3ModelExchange(model.description, unit, { maxStep });
        host.advance(0.02, { 'b.force.x': 4.9 });
        for (const dt of [0.01, 0.01, 0.02, 0.06, 0.1]) {
          host.advance(dt, { 'b.force.x': 5.1 });
          const x = Array.from(unit.getContinuousStates());
          const r = Array.from(unit.getContinuousStateDerivatives());
          const z = Array.from(unit.getEventIndicators());
          const show = (v: number[]) => v.map((a) => a.toExponential(3)).join(' ');
          console.log(
            shape.type,
            maxStep,
            'v,w',
            show(x.slice(7)),
            'a',
            show(r.slice(7)),
            'z',
            show(z)
          );
        }
        host.terminate();
      }
});
