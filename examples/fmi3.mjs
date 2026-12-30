import {
  parseFmi3Description,
  startFmi3,
  stepFmi3World,
  createWorld,
  addBody,
  createWasmStepper,
  getLinearVelocity,
  getPosition,
  step,
  snapshot,
  restore,
} from '@danielsimonjr/physjs';

// Supply a transpiled FMI 3 co-simulation component and the root XML element.
// The caller controls which code runs and which resources the component can access.
function experiment(component, root, run) {
  const description = parseFmi3Description(root);
  const instance = component.coSimulation.CoSimulationInstance.instantiateCoSimulation(
    'physjs',
    description.instantiationToken,
    '',
    false,
    false,
    false,
    false,
    new Uint32Array()
  );
  if (!instance) throw Error('Instantiation failed');
  try {
    const session = startFmi3(description, instance, { stopTime: 2 });
    const result = run(session);
    session.terminate();
    return result;
  } finally {
    instance[Symbol.dispose]();
  }
}

// Use the matching entry of functions/tests/fixtures/fmi3-motion.json.
export function verifyFmi3Motion(component, root, { stepSize, columns, samples }) {
  return experiment(component, root, (session) => {
    let worst = 0;
    function check(i) {
      for (const [k, key] of columns.entries()) {
        const delta = Math.abs(samples[i][k] - session.real(key));
        if (!(delta < 1e-11)) throw Error('Reference mismatch at ' + key + ' step ' + i);
        worst = Math.max(worst, delta);
      }
    }
    const mid = (samples.length - 1) / 2;
    check(0);
    for (let i = 1; i <= mid; i++) {
      session.advance(stepSize);
      check(i);
    }
    const point = session.snapshot();
    for (let pass = 0; pass < 2; pass++) {
      if (pass === 1) session.restore(point);
      for (let i = mid + 1; i < samples.length; i++) {
        session.advance(stepSize);
        check(i);
      }
    }
    return { name: session.description.modelIdentifier, samples: samples.length, worst };
  });
}

// The Feedthrough FMU returns a force F = -2 v on a 2 kg body.
// Semi-implicit Euler with dt=0.1 gives v[n+1] = 0.9 v[n].
export function verifyFmi3Damper(component, root) {
  return [step, createWasmStepper({ simd: 'off' }), createWasmStepper()].map((advance) =>
    experiment(component, root, (session) => {
      const world = createWorld({ dims: 2, gravity: [0, 0] });
      const body = addBody(world, { type: 'dynamic', mass: 2, linearVelocity: [1, 0] });
      const links = [
        {
          session,
          bodies: [
            {
              body,
              linearVelocity: [{ name: 'Float64_continuous_input', scale: -2 }, null],
              force: ['Float64_continuous_output', null],
            },
          ],
        },
      ];
      let worst = 0;
      function move(n) {
        stepFmi3World(world, 0.1, links, advance);
        const v = Math.pow(0.9, n);
        worst = Math.max(
          worst,
          Math.abs(getLinearVelocity(world, body)[0] - v),
          Math.abs(getPosition(world, body)[0] - 0.9 * (1 - v))
        );
      }
      for (let i = 1; i <= 10; i++) move(i);
      const state = session.snapshot(),
        rigid = snapshot(world);
      for (let i = 11; i <= 20; i++) move(i);
      session.restore(state);
      restore(world, rigid);
      for (let i = 11; i <= 20; i++) move(i);
      if (!(worst < 1e-12)) throw Error('Damper error ' + worst);
      return { worst };
    })
  );
}
