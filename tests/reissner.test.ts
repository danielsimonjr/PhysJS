import { expect, it } from 'vitest';
import {
  loadContinuum,
  serializeContinuum,
  solveSparseSpatialShell,
  spatialShellRotation,
  sparseSpatialShellResponse,
  type ReissnerResponse,
  type SpatialShellOptions,
} from '@danielsimonjr/physjs';

it('loads six-field elements from the built public package and solves a finite-rotation couple', () => {
  const options: SpatialShellOptions = {
    nodes: Array.from({ length: 6 }, (_, i) => ({
      position: [Math.floor(i / 2) * 0.5, i % 2 ? 0.1 : -0.1, 0],
      fixed: new Array<boolean>(6).fill(i < 2),
      localTorque: [0, i >= 4 ? 0.5 : 0, 0],
    })),
    elements: [0, 2].map((a) => ({
      nodes: [a, a + 2, a + 3, a + 1],
      young: 60000,
      poisson: 0,
      density: 1,
      thickness: 0.1,
      formulation: 'reissner' as const,
      torqueFactor: 0.1,
    })),
  };
  const shell = loadContinuum(
    serializeContinuum({ version: 1, type: 'sparse-spatial-shell', options }, 'yaml'),
    'yaml'
  );
  if (shell.type !== 'sparse-spatial-shell') throw Error();
  expect(solveSparseSpatialShell(shell, { steps: 2 }).residual).toBeLessThan(1e-8);
  const result: ReissnerResponse = sparseSpatialShellResponse(shell).elements[0]!.reissner!;
  expect(result.momentU[1]!).toBeGreaterThan(4.9);
  expect(spatialShellRotation(shell, 5)[1]!).toBeCloseTo(1.00013159, 7);
  expect(shell.displacement.at(-1)!).toBeCloseTo(-0.46949076, 7);
  shell.localTorque.fill(0);
  solveSparseSpatialShell(shell, { steps: 2 });
  expect(Math.hypot(...shell.displacement)).toBeLessThan(1e-8);
}, 30000);
