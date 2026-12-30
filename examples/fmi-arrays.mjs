// Check a trusted Reference FMUs StateSpace instance against independent FMPy traces.
// See docs/design/FMI.md for the native setup.

function settings({ m, n, r, inputs, parameters }) {
  return {
    maxStep: 0.001,
    stopTime: 0.5,
    ...(m === 3 && n === 3 && r === 3
      ? {}
      : { structuralParameters: { m: BigInt(m), n: BigInt(n), r: BigInt(r) } }),
    parameters,
    inputs: { u: inputs[0] },
  };
}

function measure(session, trial, mode, h) {
  const { m, n, r, inputs } = trial;
  if (
    String(session.dimensions('B')) !== String([n, m]) ||
    String(session.dimensions('C')) !== String([r, n])
  )
    throw new Error('inconsistent dimensions');
  let peak = 0;
  const check = (k) => {
    session.advance(h, { u: inputs[k] });
    const output = [...session.readArray('x'), ...session.readArray('y')];
    if (output.length !== n + r) throw new Error('wrong state or output width');
    for (let j = 0; j < n + r; j++) peak = Math.max(peak, Math.abs(trial[mode][k][j] - output[j]));
  };
  for (let k = 0; k < 10; k++) check(k);
  const saved = session.snapshot();
  for (let k = 10; k < 20; k++) check(k);
  const end = session.readArray('x');
  session.restore(saved);
  for (let k = 10; k < 20; k++) check(k);
  if (session.readArray('x').some((x, i) => x !== end[i]))
    throw new Error('state mismatch on replay');
  if (!(peak < (mode === 'CoSimulation' ? 1e-12 : 1e-10)))
    throw new Error('StateSpace error ' + peak);
  return peak;
}

export function checkNativeArrays(runFmi, root, library, fixture) {
  return fixture.trials.map((trial) =>
    ['CoSimulation', 'ModelExchange'].map((mode) =>
      runFmi(root, library, mode, settings(trial), (session) =>
        measure(session, trial, mode, fixture.h)
      )
    )
  );
}
