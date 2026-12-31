import { describe, expect, it } from 'bun:test';
import {
  createSparseStructure,
  createSparseThermal,
  createSparseThermoelastic,
  createStructure,
  createThermal,
  createThermoelastic,
  loadContinuum,
  serializeContinuum,
  solveSparseThermal,
  solveThermal,
  solveThermoelastic,
  stepSparseThermal,
  stepThermal,
  stepThermoelastic,
  structureEnergy,
  thermalEnergy,
  thermalPower,
  thermalResponse,
  thermoelasticDissipation,
  thermoelasticElementStress,
  thermoelasticStress,
  type ContinuumScenario,
  type SparseThermal,
  type Thermal,
  type ThermalElement,
  type ThermalNode,
} from '../src/index';

const HEX8_CORNERS = [
  [0, 0, 0],
  [1, 0, 0],
  [1, 1, 0],
  [0, 1, 0],
  [0, 0, 1],
  [1, 0, 1],
  [1, 1, 1],
  [0, 1, 1],
] as const;

const HEX20_EDGES = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 0],
  [4, 5],
  [5, 6],
  [6, 7],
  [7, 4],
  [0, 4],
  [1, 5],
  [2, 6],
  [3, 7],
] as const;

const TET10_CORNERS = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
] as const;

const TET10_EDGES = [
  [0, 1],
  [1, 2],
  [2, 0],
  [0, 3],
  [1, 3],
  [2, 3],
] as const;

function hex20Positions(sx = 1, sy = 1, sz = 1, bulge = 0): number[][] {
  const corners = HEX8_CORNERS.map(([x, y, z]) => [x * sx, y * sy, z * sz]);
  const mids = HEX20_EDGES.map(([a, b], idx) => {
    const p = corners[a]!;
    const q = corners[b]!;
    const m = [0.5 * (p[0]! + q[0]!), 0.5 * (p[1]! + q[1]!), 0.5 * (p[2]! + q[2]!)];
    if (bulge && idx === 0) m[1]! -= bulge;
    return m;
  });
  return [...corners, ...mids];
}

function tet10Positions(bulge = 0): number[][] {
  const corners = TET10_CORNERS.map((p) => [...p]);
  const mids = TET10_EDGES.map(([a, b], idx) => {
    const p = corners[a]!;
    const q = corners[b]!;
    const m = [0.5 * (p[0]! + q[0]!), 0.5 * (p[1]! + q[1]!), 0.5 * (p[2]! + q[2]!)];
    if (bulge && idx === 0) m[1]! += bulge;
    return m;
  });
  return [...corners, ...mids];
}

function minimalSupports(positions: readonly (readonly number[])[], zPinIndex: number) {
  // Pin node 0 at (0,0,0) in xyz, node 1 at (+L,0,0) in yz, and node at (0,+H,0) in z.
  return positions.map((position, i) => ({
    position,
    fixed: [i === 0, i === 0 || i === 1, i === 0 || i === 1 || i === zPinIndex] as [
      boolean,
      boolean,
      boolean,
    ],
  }));
}

function thermalQuadraticEnergy(t: Thermal | SparseThermal, T0: number): number {
  const theta = Array.from(t.temperature, (v) => v - T0);
  const cTheta =
    t.type === 'sparse-thermal'
      ? t.capacityMatrix.matvec(theta)
      : t.capacityMatrix.map((row) => row.reduce((acc, v, j) => acc + v * theta[j]!, 0));
  let sum = 0;
  for (let i = 0; i < theta.length; i++) sum += theta[i]! * cTheta[i]!;
  return (0.5 / T0) * sum;
}

describe('generalized thermal conduction (tet10, hex8, hex20, truss)', () => {
  it('recovers exact quadratic steady solution on tet10 and hex20 with consistent capacity and rejects lumped order-2', () => {
    const k = 6;
    const gen = 12; // -div(6 grad(300 + x(1-x))) = 12
    const exact = (x: number) => 300 + x * (1 - x);

    // Single insulated tet10 transient heating with default (consistent) capacity
    const t10Pts = tet10Positions();
    const t10Nodes: ThermalNode[] = t10Pts.map((position) => ({
      position,
      temperature: 300,
    }));
    const t10Free = createThermal({
      nodes: t10Nodes,
      elements: [
        {
          type: 'tetra',
          order: 2,
          nodes: Array.from({ length: 10 }, (_, i) => i),
          conductivity: k,
          density: 2,
          specificHeat: 5,
          generation: 10,
        },
      ],
    });
    const t10InitEnergy = thermalEnergy(t10Free, 0);
    stepThermal(t10Free, 0.1);
    for (const temp of t10Free.temperature) expect(temp).toBeCloseTo(300.1, 11);
    expect(thermalEnergy(t10Free, 0) - t10InitEnergy).toBeCloseTo(1 / 6, 11);
    for (let step = 1; step < 10; step++) stepThermal(t10Free, 0.1);
    for (const temp of t10Free.temperature) expect(temp).toBeCloseTo(301, 11);
    expect(thermalEnergy(t10Free, 0) - t10InitEnergy).toBeCloseTo(5 / 3, 11);

    const hexPts = hex20Positions(1, 1, 1);
    const hexNodes: ThermalNode[] = hexPts.map((position) => {
      const onEnds = position[0] === 0 || position[0] === 1;
      return { position, temperature: onEnds ? exact(position[0]!) : 300, fixed: onEnds };
    });
    const hexEl: ThermalElement = {
      type: 'hexa',
      order: 2,
      nodes: Array.from({ length: 20 }, (_, i) => i),
      conductivity: k,
      density: 2,
      specificHeat: 5,
      generation: gen,
    };

    for (const create of [createThermal, createSparseThermal]) {
      expect(() => create({ nodes: hexNodes, elements: [hexEl], capacityModel: 'lumped' })).toThrow(
        /hex20.*consistent/i
      );
      for (const capacityModel of [undefined, 'consistent'] as const) {
        const th = create({
          nodes: hexNodes,
          elements: [hexEl],
          ...(capacityModel !== undefined && { capacityModel }),
        });
        const totalCap = th.capacity.reduce((a, b) => a + b, 0);
        expect(totalCap).toBeCloseTo(10, 12);
        const report = th.type === 'thermal' ? solveThermal(th) : solveSparseThermal(th);
        expect(report.balance).toBeCloseTo(0, 10);
        expect(report.residual).toBeLessThan(1e-10);
        for (const [i, p] of hexPts.entries()) {
          expect(th.temperature[i]).toBeCloseTo(exact(p[0]!), 11);
        }
        const center = thermalResponse(th, 0, [0, 0, 0]);
        expect(center.temperature).toBeCloseTo(300.25, 11);
        expect(center.gradient[0]).toBeCloseTo(0, 11);
        const quarter = thermalResponse(th, 0, [-0.5, 0, 0]);
        expect(quarter.temperature).toBeCloseTo(exact(0.25), 11);
        expect(quarter.gradient[0]).toBeCloseTo(0.5, 11);
        expect(quarter.flux[0]).toBeCloseTo(-3, 11);
      }
    }

    // Unit cube split into 6 Kuhn tet10 elements: fix x=0 and x=1 (sides y=0/1, z=0/1 have grad T . n = 0).
    // Every interior and side-face node must recover exact(x) = 300 + x(1-x) to machine precision!
    const cubePts: number[][] = [];
    const cubeId = (x: number, y: number, z: number) => (x * 2 + y) * 2 + z;
    for (let x = 0; x <= 1; x++)
      for (let y = 0; y <= 1; y++) for (let z = 0; z <= 1; z++) cubePts.push([x, y, z]);
    const edgeMap = new Map<string, number>();
    const midOf = (a: number, b: number) => {
      const key = Math.min(a, b) + ',' + Math.max(a, b);
      let id = edgeMap.get(key);
      if (id === undefined) {
        id = cubePts.length;
        const p = cubePts[a]!;
        const q = cubePts[b]!;
        cubePts.push([0.5 * (p[0]! + q[0]!), 0.5 * (p[1]! + q[1]!), 0.5 * (p[2]! + q[2]!)]);
        edgeMap.set(key, id);
      }
      return id;
    };
    const kuhnCorners: number[][] = [];
    const a0 = cubeId(0, 0, 0),
      d0 = cubeId(1, 1, 1);
    for (const [dx, dy, dz] of [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ] as const) {
      const p = cubeId(dx, dy, dz);
      for (const q of [cubeId(1 - dz, 1 - dx, 1 - dy), cubeId(1 - dy, 1 - dz, 1 - dx)]) {
        kuhnCorners.push([a0, p, q, d0]);
      }
    }
    const tet10Elements: ThermalElement[] = kuhnCorners.map((c) => ({
      type: 'tetra',
      order: 2,
      nodes: [...c, ...TET10_EDGES.map(([i, j]) => midOf(c[i]!, c[j]!))],
      conductivity: k,
      density: 3,
      specificHeat: 4,
      generation: gen,
    }));
    const t10MeshNodes = cubePts.map((position) => {
      const fixed = position[0] === 0 || position[0] === 1;
      return { position, temperature: fixed ? exact(position[0]!) : 300, fixed };
    });
    expect(() =>
      createThermal({ nodes: t10MeshNodes, elements: tet10Elements, capacityModel: 'lumped' })
    ).toThrow(/tet10.*consistent/i);
    const t10Mesh = createThermal({
      nodes: t10MeshNodes,
      elements: tet10Elements,
    });
    expect(t10Mesh.capacity.reduce((a, b) => a + b, 0)).toBeCloseTo(12, 12);
    const t10Report = solveThermal(t10Mesh);
    expect(t10Report.balance).toBeCloseTo(0, 10);
    for (const [i, p] of cubePts.entries()) {
      expect(t10Mesh.temperature[i]).toBeCloseTo(exact(p[0]!), 11);
    }
    const resp = thermalResponse(t10Mesh, 0, [0.25, 0.25, 0.25]);
    const el0Corners = kuhnCorners[0]!;
    const cx = el0Corners.reduce((s, id) => s + cubePts[id]![0]!, 0) / 4;
    expect(resp.temperature).toBeCloseTo(exact(cx), 11);
    expect(resp.gradient[0]).toBeCloseTo(1 - 2 * cx, 11);
  });

  it('defaults order-2 thermal elements to consistent capacity, gives uniform +10 K/s heating, and rejects lumped', () => {
    const cases = [
      {
        label: 'tet10',
        positions: tet10Positions(),
        element: {
          type: 'tetra' as const,
          order: 2 as const,
          nodes: Array.from({ length: 10 }, (_, i) => i),
          conductivity: 1e-12,
          density: 1,
          specificHeat: 1,
          generation: 10,
        },
        expectedCapacity: 1 / 6,
      },
      {
        label: 'hex20',
        positions: hex20Positions(),
        element: {
          type: 'hexa' as const,
          order: 2 as const,
          nodes: Array.from({ length: 20 }, (_, i) => i),
          conductivity: 1e-12,
          density: 1,
          specificHeat: 1,
          generation: 10,
        },
        expectedCapacity: 1,
      },
    ];

    for (const c of cases) {
      const nodes: ThermalNode[] = c.positions.map((position) => ({ position, temperature: 300 }));
      for (const create of [createThermal, createSparseThermal]) {
        expect(() => create({ nodes, elements: [c.element], capacityModel: 'lumped' })).toThrow(
          new RegExp(`${c.label}.*consistent`, 'i')
        );

        for (const capacityModel of [undefined, 'consistent'] as const) {
          for (const method of ['backward-euler', 'crank-nicolson'] as const) {
            const th = create({
              nodes,
              elements: [c.element],
              ...(capacityModel !== undefined && { capacityModel }),
            });
            expect(th.capacity.reduce((a, b) => a + b, 0)).toBeCloseTo(c.expectedCapacity, 12);
            if (th.type === 'thermal') stepThermal(th, 1e-4, method);
            else stepSparseThermal(th, 1e-4, method);
            for (let i = 0; i < th.rate.length; i++) {
              expect(th.rate[i]).toBeCloseTo(10, 8);
              expect(th.temperature[i]).toBeCloseTo(300 + 1e-3, 10);
            }
          }
        }
      }
    }

    // Mixed linear + order-2 mesh: whole mesh uses consistent by default and rejects explicit lumped
    const t10Pts = tet10Positions();
    const mixedNodes: ThermalNode[] = [
      ...t10Pts.map((position) => ({ position, temperature: 300 })),
      { position: [2, 0, 0], temperature: 300 },
    ];
    const mixedElements: ThermalElement[] = [
      {
        type: 'tetra',
        order: 2,
        nodes: Array.from({ length: 10 }, (_, i) => i),
        conductivity: 1e-12,
        density: 1,
        specificHeat: 1,
        generation: 10,
      },
      {
        type: 'truss',
        nodes: [1, 10],
        area: 1,
        conductivity: 1e-12,
        density: 1,
        specificHeat: 1,
        generation: 10,
      },
    ];
    for (const create of [createThermal, createSparseThermal]) {
      expect(() =>
        create({ nodes: mixedNodes, elements: mixedElements, capacityModel: 'lumped' })
      ).toThrow(/tet10.*consistent/i);
      const mixed = create({ nodes: mixedNodes, elements: mixedElements });
      // Truss off-diagonal capacity (1, 10) must be nonzero because consistent applies to whole mesh
      if (mixed.type === 'thermal') {
        expect(mixed.capacityMatrix[1]![10]).toBeCloseTo(1 / 6, 12);
        stepThermal(mixed, 1e-4);
      } else {
        stepSparseThermal(mixed, 1e-4);
      }
      for (const r of mixed.rate) expect(r).toBeCloseTo(10, 8);
    }

    // Linear-only mesh keeps lumped default
    const linearOnly = createThermal({
      nodes: HEX8_CORNERS.map((position) => ({ position: [...position], temperature: 300 })),
      elements: [
        {
          type: 'hexa',
          nodes: [0, 1, 2, 3, 4, 5, 6, 7],
          conductivity: 2,
          density: 1,
          specificHeat: 1,
        },
      ],
    });
    expect(linearOnly.capacityMatrix[0]![1]).toBe(0);
    expect(linearOnly.capacityMatrix[0]![0]).toBeCloseTo(1 / 8, 12);
  });

  it('handles transient tet10 and hex20 heating and insulated redistribution with nonzero conductivity', () => {
    const cases = [
      {
        positions: tet10Positions(),
        element: {
          type: 'tetra' as const,
          order: 2 as const,
          nodes: Array.from({ length: 10 }, (_, i) => i),
          conductivity: 5,
          density: 1,
          specificHeat: 1,
        },
        // Reference tet10: V = 1/6, mean(x) = 1/4 => integral(300 + 10x) = (1/6) * 302.5
        expectedGradientEnergy: 302.5 / 6,
      },
      {
        positions: hex20Positions(),
        element: {
          type: 'hexa' as const,
          order: 2 as const,
          nodes: Array.from({ length: 20 }, (_, i) => i),
          conductivity: 5,
          density: 1,
          specificHeat: 1,
        },
        // Unit hex20: V = 1, mean(x) = 1/2 => integral(300 + 10x) = 305
        expectedGradientEnergy: 305,
      },
    ];

    for (const c of cases) {
      for (const method of ['backward-euler', 'crank-nicolson'] as const) {
        const heated = createThermal({
          nodes: c.positions.map((position) => ({ position, temperature: 300 })),
          elements: [{ ...c.element, generation: 10 }],
        });
        for (let i = 0; i < 5; i++) stepThermal(heated, 0.1, method);
        for (const temp of heated.temperature) expect(temp).toBeCloseTo(305, 10);
      }

      const grad = createThermal({
        nodes: c.positions.map((position) => ({
          position,
          temperature: 300 + 10 * position[0]!,
        })),
        elements: [c.element],
      });
      const initialEnergy = thermalEnergy(grad, 0);
      expect(initialEnergy).toBeCloseTo(c.expectedGradientEnergy, 11);
      const initialRange = Math.max(...grad.temperature) - Math.min(...grad.temperature);
      for (let i = 0; i < 5; i++) {
        const rep = stepThermal(grad, 0.05, 'crank-nicolson');
        expect(rep.balance).toBeCloseTo(0, 10);
      }
      expect(thermalEnergy(grad, 0)).toBeCloseTo(initialEnergy, 10);
      const finalRange = Math.max(...grad.temperature) - Math.min(...grad.temperature);
      expect(finalRange).toBeLessThan(initialRange - 1);
    }
  });

  it('supports 1D truss thermal conduction with end-cap convection/flux and quad4/quad8/tri6 boundaries', () => {
    // 2-segment inclined 3D truss of total length L = 2 along (3/5, 4/5, 0), A = 0.2, k = 10
    const dir = [0.6, 0.8, 0];
    const trussThermal = createThermal({
      nodes: [
        { position: [0, 0, 0], temperature: 100, fixed: true },
        { position: [dir[0]!, dir[1]!, 0], temperature: 20 },
        { position: [2 * dir[0]!, 2 * dir[1]!, 0], temperature: 20 },
      ],
      elements: [
        { type: 'truss', nodes: [0, 1], area: 0.2, conductivity: 10, density: 5, specificHeat: 2 },
        { type: 'truss', nodes: [1, 2], area: 0.2, conductivity: 10, density: 5, specificHeat: 2 },
      ],
      boundaries: [{ nodes: [2], area: 0.2, convection: 5, ambient: 20, flux: 0 }],
    });
    // Exact 1D steady solution: R_cond = L/(k*A) = 2/2 = 1 K/W; R_conv = 1/(h*A) = 1/1 = 1 K/W
    // Q = (100 - 20) / (1 + 1) = 40 W; T(L) = 20 + 40*1 = 60; T(L/2) = 80.
    const report = solveThermal(trussThermal);
    expect(trussThermal.temperature[1]).toBeCloseTo(80, 11);
    expect(trussThermal.temperature[2]).toBeCloseTo(60, 11);
    expect(report.reactionPower).toBeCloseTo(40, 10);
    expect(report.convectionPower).toBeCloseTo(-40, 10);
    expect(report.balance).toBeCloseTo(0, 10);
    const mid = thermalResponse(trussThermal, 0, 0.5);
    expect(mid.temperature).toBeCloseTo(90, 11);
    expect(mid.gradient[0]).toBeCloseTo(-20 * 0.6, 11);
    expect(mid.gradient[1]).toBeCloseTo(-20 * 0.8, 11);
    expect(mid.flux[0]).toBeCloseTo(200 * 0.6, 10);

    // Hex8 with quad4 convection + flux boundary on x = 1 face [1, 2, 6, 5]
    const hex8 = createThermal({
      nodes: HEX8_CORNERS.map((position) => ({
        position: [...position],
        temperature: position[0] === 0 ? 100 : 20,
        fixed: position[0] === 0,
      })),
      elements: [
        {
          type: 'hexa',
          nodes: [0, 1, 2, 3, 4, 5, 6, 7],
          conductivity: 4,
          density: 2,
          specificHeat: 3,
        },
      ],
      boundaries: [{ nodes: [1, 2, 6, 5], convection: 4, ambient: 20, flux: 16 }],
    });
    // 1D balance on x in [0,1]: k*(T0 - T1) = h*(T1 - Tamb) - q_in => 4*(100 - T1) = 4*(T1 - 20) - 16 => 8*T1 = 496 => T1 = 62
    const hexRep = solveThermal(hex8);
    expect(hexRep.balance).toBeCloseTo(0, 10);
    for (const i of [1, 2, 5, 6]) expect(hex8.temperature[i]).toBeCloseTo(62, 10);
    expect(hexRep.appliedPower).toBeCloseTo(16, 10);

    // Hex20 with quad8 convection boundary on x = 1 face (corners [1, 2, 6, 5], midsides [9, 18, 13, 17])
    const h20Pts = hex20Positions();
    const hex20 = createSparseThermal({
      nodes: h20Pts.map((position) => ({
        position,
        temperature: position[0] === 0 ? 100 : 20,
        fixed: position[0] === 0,
      })),
      elements: [
        {
          type: 'hexa',
          order: 2,
          nodes: Array.from({ length: 20 }, (_, i) => i),
          conductivity: 4,
          density: 2,
          specificHeat: 3,
        },
      ],
      boundaries: [{ nodes: [1, 2, 6, 5, 9, 18, 13, 17], convection: 4, ambient: 20, flux: 16 }],
    });
    const h20Rep = solveSparseThermal(hex20);
    expect(h20Rep.balance).toBeCloseTo(0, 10);
    for (const i of [1, 2, 5, 6, 9, 13, 17, 18]) expect(hex20.temperature[i]).toBeCloseTo(62, 10);

    // Tet10 with tri6 boundary on z = 0 face (corners [0, 1, 2], midsides [4, 5, 6])
    const t10Pts = tet10Positions();
    const tet10 = createThermal({
      nodes: t10Pts.map((position) => ({
        position,
        temperature: 20,
        fixed: position[2] === 1,
      })),
      elements: [
        {
          type: 'tetra',
          order: 2,
          nodes: Array.from({ length: 10 }, (_, i) => i),
          conductivity: 5,
          density: 2,
          specificHeat: 3,
        },
      ],
      boundaries: [{ nodes: [0, 1, 2, 4, 5, 6], flux: 10 }],
    });
    const pwr = thermalPower(tet10);
    // Area of right triangle (0,0)-(1,0)-(0,1) is 0.5 -> total flux power = 5 W
    expect(pwr.applied.reduce((a, b) => a + b, 0)).toBeCloseTo(5, 11);
    const t10Rep = solveThermal(tet10);
    expect(t10Rep.balance).toBeCloseTo(0, 10);
    expect(t10Rep.reactionPower).toBeCloseTo(-5, 10);
  });

  it('rejects linear boundary faces on quadratic volumes and bow-tie quad4 faces on rotated hex8', () => {
    const t10Pts = tet10Positions();
    const h20Pts = hex20Positions();
    for (const create of [createThermal, createSparseThermal]) {
      expect(() =>
        create({
          nodes: t10Pts.map((position) => ({ position, temperature: 300 })),
          elements: [
            {
              type: 'tetra',
              order: 2,
              nodes: Array.from({ length: 10 }, (_, i) => i),
              conductivity: 5,
              density: 1,
              specificHeat: 1,
            },
          ],
          boundaries: [{ nodes: [0, 1, 2], flux: 10 }],
        })
      ).toThrow();
      expect(() =>
        create({
          nodes: h20Pts.map((position) => ({ position, temperature: 300 })),
          elements: [
            {
              type: 'hexa',
              order: 2,
              nodes: Array.from({ length: 20 }, (_, i) => i),
              conductivity: 5,
              density: 1,
              specificHeat: 1,
            },
          ],
          boundaries: [{ nodes: [1, 2, 6, 5], flux: 10 }],
        })
      ).toThrow();

      // Matching quadratic faces remain accepted
      const okTet = create({
        nodes: t10Pts.map((position) => ({ position, temperature: 300 })),
        elements: [
          {
            type: 'tetra',
            order: 2,
            nodes: Array.from({ length: 10 }, (_, i) => i),
            conductivity: 5,
            density: 1,
            specificHeat: 1,
          },
        ],
        boundaries: [{ nodes: [0, 1, 2, 4, 5, 6], flux: 10 }],
      });
      expect(okTet.boundaries[0]!.area).toBeCloseTo(0.5, 12);
      const okHex = create({
        nodes: h20Pts.map((position) => ({ position, temperature: 300 })),
        elements: [
          {
            type: 'hexa',
            order: 2,
            nodes: Array.from({ length: 20 }, (_, i) => i),
            conductivity: 5,
            density: 1,
            specificHeat: 1,
          },
        ],
        boundaries: [{ nodes: [1, 2, 6, 5, 9, 18, 13, 17], flux: 10 }],
      });
      expect(okHex.boundaries[0]!.area).toBeCloseTo(1, 12);
    }

    // Rotated unit hex8 by 0.37 rad about z
    const c = Math.cos(0.37);
    const s = Math.sin(0.37);
    const rotHex8 = HEX8_CORNERS.map(([x, y, z]) => [c * x - s * y, s * x + c * y, z]);
    for (const create of [createThermal, createSparseThermal]) {
      expect(() =>
        create({
          nodes: rotHex8.map((position) => ({ position, temperature: 300 })),
          elements: [
            {
              type: 'hexa',
              nodes: [0, 1, 2, 3, 4, 5, 6, 7],
              conductivity: 4,
              density: 1,
              specificHeat: 1,
            },
          ],
          boundaries: [{ nodes: [1, 6, 2, 5], flux: 10 }],
        })
      ).toThrow();

      for (const face of [
        [1, 2, 6, 5],
        [5, 6, 2, 1],
      ]) {
        const ok = create({
          nodes: rotHex8.map((position) => ({ position, temperature: 300 })),
          elements: [
            {
              type: 'hexa',
              nodes: [0, 1, 2, 3, 4, 5, 6, 7],
              conductivity: 4,
              density: 1,
              specificHeat: 1,
            },
          ],
          boundaries: [{ nodes: face, flux: 10 }],
        });
        expect(ok.boundaries[0]!.area).toBeCloseTo(1, 12);
        expect(thermalPower(ok).applied.reduce((a, b) => a + b, 0)).toBeCloseTo(10, 12);
      }
    }
  });

  it('achieves second-order Crank-Nicolson transient convergence on hex8 and truss', () => {
    // 1D bar of 1 element with insulated ends: exact decay of mode [1, -1]
    // For truss of length L=1, A=1, k=2, rho=1, cp=1: K = 2[[1,-1],[-1,1]], C_lumped = 0.5*I -> lambda = 8
    const lambda = 8;
    const errTruss = (steps: number) => {
      const dt = 0.25 / steps;
      const th = createThermal({
        nodes: [
          { position: [0, 0, 0], temperature: 10 },
          { position: [1, 0, 0], temperature: -10 },
        ],
        elements: [
          { type: 'truss', nodes: [0, 1], area: 1, conductivity: 2, density: 1, specificHeat: 1 },
        ],
        capacityModel: 'lumped',
      });
      for (let i = 0; i < steps; i++) {
        const rep = stepThermal(th, dt, 'crank-nicolson');
        expect(rep.balance).toBeCloseTo(0, 11);
        expect(thermalEnergy(th, 0)).toBeCloseTo(0, 11);
      }
      return Math.abs(th.temperature[0]! - 10 * Math.exp(-lambda * 0.25));
    };
    const ratioTruss = errTruss(8) / errTruss(16);
    expect(ratioTruss).toBeGreaterThan(3.95);
    expect(ratioTruss).toBeLessThan(4.1);

    // Unit cube hex8 with k=2, rho=1, cp=1, lumped, insulated, +10 at x=0 and -10 at x=1 -> lambda = 8
    const errHex8 = (steps: number) => {
      const dt = 0.25 / steps;
      const th = createThermal({
        nodes: HEX8_CORNERS.map((position) => ({
          position: [...position],
          temperature: position[0] === 0 ? 10 : -10,
        })),
        elements: [
          {
            type: 'hexa',
            nodes: [0, 1, 2, 3, 4, 5, 6, 7],
            conductivity: 2,
            density: 1,
            specificHeat: 1,
          },
        ],
        capacityModel: 'lumped',
      });
      for (let i = 0; i < steps; i++) {
        const rep = stepThermal(th, dt, 'crank-nicolson');
        expect(rep.balance).toBeCloseTo(0, 11);
        expect(thermalEnergy(th, 0)).toBeCloseTo(0, 11);
      }
      const exact = 10 * Math.exp(-2);
      expect(th.temperature[1]! + th.temperature[0]!).toBeCloseTo(0, 12);
      return Math.abs(th.temperature[0]! - exact);
    };
    const ratioHex8 = errHex8(8) / errHex8(16);
    expect(ratioHex8).toBeGreaterThan(3.95);
    expect(ratioHex8).toBeLessThan(4.1);
  });
});

describe('generalized thermoelasticity (tet10, hex8, hex20, truss)', () => {
  const alpha = 1e-4;
  const Tref = 293.15;
  const dT = 50;
  const E = 10000;
  const nu = 0.25;
  const expansion = { coefficient: alpha, referenceTemperature: Tref };

  it('recovers exact stress-free thermal expansion across curved tet10, hex8, hex20 and inclined truss', () => {
    const cases = [
      {
        name: 'curved tet10',
        positions: tet10Positions(0.05),
        sEl: {
          type: 'tetra' as const,
          order: 2 as const,
          nodes: Array.from({ length: 10 }, (_, i) => i),
          young: E,
          poisson: nu,
          density: 10,
        },
        tEl: {
          type: 'tetra' as const,
          order: 2 as const,
          nodes: Array.from({ length: 10 }, (_, i) => i),
          conductivity: 5,
          density: 10,
          specificHeat: 10,
        },
        coords: [0.25, 0.25, 0.25] as const,
      },
      {
        name: 'hex8',
        positions: HEX8_CORNERS.map((p) => [...p]),
        sEl: {
          type: 'hexa' as const,
          nodes: [0, 1, 2, 3, 4, 5, 6, 7],
          young: E,
          poisson: nu,
          density: 10,
        },
        tEl: {
          type: 'hexa' as const,
          nodes: [0, 1, 2, 3, 4, 5, 6, 7],
          conductivity: 5,
          density: 10,
          specificHeat: 10,
        },
        coords: [0, 0, 0] as const,
      },
      {
        name: 'hex8 with curvature',
        positions: HEX8_CORNERS.map((p) => [...p]),
        sEl: {
          type: 'hexa' as const,
          curvature: true,
          nodes: [0, 1, 2, 3, 4, 5, 6, 7],
          young: E,
          poisson: nu,
          density: 10,
        },
        tEl: {
          type: 'hexa' as const,
          nodes: [0, 1, 2, 3, 4, 5, 6, 7],
          conductivity: 5,
          density: 10,
          specificHeat: 10,
        },
        coords: [0.3, -0.2, 0.4] as const,
      },
      {
        name: 'curved hex20',
        positions: hex20Positions(1, 1, 1, 0.04),
        sEl: {
          type: 'hexa' as const,
          order: 2 as const,
          nodes: Array.from({ length: 20 }, (_, i) => i),
          young: E,
          poisson: nu,
          density: 10,
        },
        tEl: {
          type: 'hexa' as const,
          order: 2 as const,
          nodes: Array.from({ length: 20 }, (_, i) => i),
          conductivity: 5,
          density: 10,
          specificHeat: 10,
        },
        coords: [0.2, -0.3, 0.5] as const,
      },
    ];

    for (const c of cases) {
      for (const sparse of [false, true]) {
        const s = (sparse ? createSparseStructure : createStructure)({
          gravity: [0, 0, 0],
          nodes: minimalSupports(c.positions, c.sEl.type === 'tetra' ? 2 : 3),
          elements: [c.sEl],
        });
        const t = (sparse ? createSparseThermal : createThermal)({
          nodes: c.positions.map((position) => ({ position, temperature: Tref + dT })),
          elements: [c.tEl],
        });
        solveThermoelastic(s, t, expansion, { relativeTolerance: 1e-13 });
        for (let i = 0; i < c.positions.length; i++) {
          for (let j = 0; j < 3; j++) {
            expect(s.displacement[3 * i + j]).toBeCloseTo(alpha * dT * c.positions[i]![j]!, 11);
          }
        }
        const st = thermoelasticStress(s, t, 0, expansion, c.coords);
        expect(st.thermalStrain).toBeCloseTo(alpha * dT, 12);
        for (const v of st.elasticStrain.flat()) expect(v).toBeCloseTo(0, 11);
        for (const v of st.stress.flat()) expect(v).toBeCloseTo(0, 7);
        for (const v of s.reaction) expect(v).toBeCloseTo(0, 7);
      }
    }

    // Genuinely inclined 3D truss along dir = [0.6, 0.8, 0] with L = 2 (node 1 at [1.2, 1.6, 0]).
    // Perpendicular zero-expansion trusses suppress transverse rigid/mechanism modes without blocking axial expansion.
    const dir = [0.6, 0.8, 0];
    const L = 2;
    const p1 = [L * dir[0]!, L * dir[1]!, 0];
    const trussPositions = [
      [0, 0, 0],
      p1,
      [p1[0]! - 0.8, p1[1]! + 0.6, 0], // perpendicular in xy
      [p1[0]!, p1[1]!, 1], // perpendicular in z
    ];
    const sTruss = createStructure({
      gravity: [0, 0, 0],
      nodes: trussPositions.map((position, i) => ({
        position,
        fixed: i === 1 ? [false, false, false] : [true, true, true],
      })),
      elements: [
        { type: 'truss', nodes: [0, 1], area: 0.5, young: E, density: 10 },
        { type: 'truss', nodes: [1, 2], area: 0.5, young: E, density: 10 },
        { type: 'truss', nodes: [1, 3], area: 0.5, young: E, density: 10 },
      ],
    });
    const tTruss = createThermal({
      nodes: trussPositions.map((position) => ({ position, temperature: Tref + dT })),
      elements: [
        { type: 'truss', nodes: [0, 1], area: 0.5, conductivity: 5, density: 10, specificHeat: 10 },
        { type: 'truss', nodes: [1, 2], area: 0.5, conductivity: 5, density: 10, specificHeat: 10 },
        { type: 'truss', nodes: [1, 3], area: 0.5, conductivity: 5, density: 10, specificHeat: 10 },
      ],
    });
    const inclinedExp = {
      coefficient: [alpha, 0, 0],
      referenceTemperature: [Tref, Tref, Tref],
    };
    solveThermoelastic(sTruss, tTruss, inclinedExp);
    expect(sTruss.displacement[3]).toBeCloseTo(0.006, 12);
    expect(sTruss.displacement[4]).toBeCloseTo(0.008, 12);
    expect(sTruss.displacement[5]).toBeCloseTo(0, 12);
    const trussStress = thermoelasticElementStress(sTruss, tTruss, 0, inclinedExp, 0.5);
    if (trussStress.type !== 'truss') throw new Error('Expected truss stress');
    expect(trussStress.strain).toBeCloseTo(0.005, 12);
    expect(trussStress.thermalStrain).toBeCloseTo(0.005, 12);
    expect(trussStress.elasticStrain).toBeCloseTo(0, 12);
    expect(trussStress.stress).toBeCloseTo(0, 9);
    expect(trussStress.force).toBeCloseTo(0, 9);
  });

  it('uses mean deltaT consistently between truss load and stress across xi = 0, 0.5, 1', () => {
    const exp300 = { coefficient: 1e-4, referenceTemperature: 300 };
    // Free truss from [0,0,0] to [2,0,0] with T = [300, 400] -> mean dT = 50 K
    const sFree = createStructure({
      gravity: [0, 0, 0],
      nodes: [
        { position: [0, 0, 0], fixed: [true, true, true] },
        { position: [2, 0, 0], fixed: [false, true, true] },
      ],
      elements: [{ type: 'truss', nodes: [0, 1], area: 0.5, young: 10000, density: 10 }],
    });
    const tGrad = createThermal({
      nodes: [
        { position: [0, 0, 0], temperature: 300 },
        { position: [2, 0, 0], temperature: 400 },
      ],
      elements: [
        { type: 'truss', nodes: [0, 1], area: 0.5, conductivity: 5, density: 10, specificHeat: 10 },
      ],
    });
    solveThermoelastic(sFree, tGrad, exp300);
    expect(sFree.displacement[3]).toBeCloseTo(0.01, 12);
    for (const xi of [0, 0.5, 1]) {
      const st = thermoelasticElementStress(sFree, tGrad, 0, exp300, xi);
      if (st.type !== 'truss') throw new Error('Expected truss stress');
      expect(st.stress).toBeCloseTo(0, 10);
      expect(st.force).toBeCloseTo(0, 10);
    }

    // Clamp both ends of the same bar -> stress = -E*alpha*mean(dT) = -50 Pa, force = -25 N everywhere
    const sClamp = createStructure({
      gravity: [0, 0, 0],
      nodes: [
        { position: [0, 0, 0], fixed: [true, true, true] },
        { position: [2, 0, 0], fixed: [true, true, true] },
      ],
      elements: [{ type: 'truss', nodes: [0, 1], area: 0.5, young: 10000, density: 10 }],
    });
    solveThermoelastic(sClamp, tGrad, exp300);
    expect(sClamp.reaction[3]).toBeCloseTo(-25, 10);
    for (const xi of [0, 0.5, 1]) {
      const st = thermoelasticElementStress(sClamp, tGrad, 0, exp300, xi);
      if (st.type !== 'truss') throw new Error('Expected truss stress');
      expect(st.stress).toBeCloseTo(-50, 10);
      expect(st.force).toBeCloseTo(-25, 10);
    }
  });

  it('recovers exact fully constrained and uniaxially constrained thermal stresses', () => {
    const bulkTerm = E / (1 - 2 * nu); // 3*lambda + 2*mu = 20000
    // Fully clamped hex20 with spatially varying linear temperature T(x) = Tref + 10 + 40*x
    const pts = hex20Positions();
    const s = createSparseStructure({
      gravity: [0, 0, 0],
      nodes: pts.map((position) => ({ position, fixed: [true, true, true] })),
      elements: [
        {
          type: 'hexa',
          order: 2,
          nodes: Array.from({ length: 20 }, (_, i) => i),
          young: E,
          poisson: nu,
          density: 10,
        },
      ],
    });
    const t = createSparseThermal({
      nodes: pts.map((position) => ({ position, temperature: Tref + 10 + 40 * position[0]! })),
      elements: [
        {
          type: 'hexa',
          order: 2,
          nodes: Array.from({ length: 20 }, (_, i) => i),
          conductivity: 5,
          density: 10,
          specificHeat: 10,
        },
      ],
    });
    solveThermoelastic(s, t, expansion);
    for (const r of [-1, 0, 0.5, 1]) {
      const x = 0.5 * (r + 1);
      const localDT = 10 + 40 * x;
      const st = thermoelasticStress(s, t, 0, expansion, [r, 0, 0]);
      for (const j of [0, 1, 2])
        expect(st.stress[j]![j]).toBeCloseTo(-bulkTerm * alpha * localDT, 8);
      expect(st.vonMises).toBeCloseTo(0, 8);
    }

    // Axially clamped (x=0 and x=1 fixed in x), laterally free hex8 prism -> sigma_xx = -E*alpha*dT, lateral strain = (1+nu)*alpha*dT
    const sUni = createStructure({
      gravity: [0, 0, 0],
      nodes: HEX8_CORNERS.map((position, i) => ({
        position: [...position],
        fixed: [
          position[0] === 0 || position[0] === 1,
          i === 0 || i === 1 || i === 4 || i === 5, // y=0 plane prevents y translation & rotation
          i === 0 || i === 1 || i === 2 || i === 3, // z=0 plane prevents z translation
        ],
      })),
      elements: [
        {
          type: 'hexa',
          nodes: [0, 1, 2, 3, 4, 5, 6, 7],
          young: E,
          poisson: nu,
          density: 10,
        },
      ],
    });
    const tUni = createThermal({
      nodes: HEX8_CORNERS.map((position) => ({ position: [...position], temperature: Tref + dT })),
      elements: [
        {
          type: 'hexa',
          nodes: [0, 1, 2, 3, 4, 5, 6, 7],
          conductivity: 5,
          density: 10,
          specificHeat: 10,
        },
      ],
    });
    solveThermoelastic(sUni, tUni, expansion);
    const uni = thermoelasticStress(sUni, tUni, 0, expansion, [0, 0, 0]);
    expect(uni.stress[0]![0]).toBeCloseTo(-E * alpha * dT, 8);
    expect(uni.stress[1]![1]).toBeCloseTo(0, 8);
    expect(uni.stress[2]![2]).toBeCloseTo(0, 8);
    expect(uni.strain[1]![1]).toBeCloseTo((1 + nu) * alpha * dT, 11);
    expect(uni.strain[2]![2]).toBeCloseTo((1 + nu) * alpha * dT, 11);

    // Fully clamped inclined truss -> stress = -E*alpha*mean(dT), force = -E*A*alpha*mean(dT)
    const sClampTruss = createStructure({
      gravity: [0, 0, 0],
      nodes: [
        { position: [0, 0, 0], fixed: [true, true, true] },
        { position: [3, 4, 0], fixed: [true, true, true] },
      ],
      elements: [{ type: 'truss', nodes: [0, 1], area: 0.2, young: E, density: 10 }],
    });
    const tClampTruss = createThermal({
      nodes: [
        { position: [0, 0, 0], temperature: Tref + 20 },
        { position: [3, 4, 0], temperature: Tref + 60 },
      ],
      elements: [
        { type: 'truss', nodes: [0, 1], area: 0.2, conductivity: 5, density: 10, specificHeat: 10 },
      ],
    });
    solveThermoelastic(sClampTruss, tClampTruss, expansion);
    const ct = thermoelasticElementStress(sClampTruss, tClampTruss, 0, expansion, 0.5);
    if (ct.type !== 'truss') throw new Error('Expected truss stress');
    expect(ct.stress).toBeCloseTo(-E * alpha * 40, 8);
    expect(ct.force).toBeCloseTo(-E * 0.2 * alpha * 40, 8);
    // Reaction at node 1 must oppose outward expansion force (+F * dir) -> -F * dir
    const expectedF = E * 0.2 * alpha * 40;
    expect(sClampTruss.reaction[3]).toBeCloseTo(-expectedF * 0.6, 8);
    expect(sClampTruss.reaction[4]).toBeCloseTo(-expectedF * 0.8, 8);
  });

  it('passes exact stress-free thermal bending patch test on hex20 and curvature hex8', () => {
    // Linear transverse temperature T(y) = Tref + g * y on a cantilever of length L = 4, height H = 1, width W = 1.
    // Exact 3D compatible strain field for epsilon_xx = epsilon_yy = epsilon_zz = alpha*g*y (zero shear):
    // u_x = alpha*g*x*y, u_y = 0.5*alpha*g*(y^2 - x^2 - z^2), u_z = alpha*g*y*z -> zero stress everywhere!
    const L = 4;
    const g = 10; // K/m
    const exactU = (p: readonly number[]) => {
      const [x, y, z] = p as [number, number, number];
      return [alpha * g * x * y, 0.5 * alpha * g * (y * y - x * x - z * z), alpha * g * y * z];
    };

    const hex20Pts = hex20Positions(L, 1, 1);
    const s20 = createStructure({
      gravity: [0, 0, 0],
      nodes: hex20Pts.map((position, i) => ({
        position,
        fixed: [i === 0 || i === 3 || i === 4, i === 0, i === 0 || i === 3],
      })),
      elements: [
        {
          type: 'hexa',
          order: 2,
          nodes: Array.from({ length: 20 }, (_, i) => i),
          young: E,
          poisson: nu,
          density: 10,
        },
      ],
    });
    const t20 = createThermal({
      nodes: hex20Pts.map((position) => ({ position, temperature: Tref + g * position[1]! })),
      elements: [
        {
          type: 'hexa',
          order: 2,
          nodes: Array.from({ length: 20 }, (_, i) => i),
          conductivity: 5,
          density: 10,
          specificHeat: 10,
        },
      ],
    });
    solveThermoelastic(s20, t20, expansion);
    expect(s20.displacement[3 * 1 + 1]).toBeCloseTo(-0.008, 11);
    for (let i = 0; i < hex20Pts.length; i++) {
      const ref = exactU(hex20Pts[i]!);
      for (let j = 0; j < 3; j++) expect(s20.displacement[3 * i + j]).toBeCloseTo(ref[j]!, 10);
    }
    const st20 = thermoelasticStress(s20, t20, 0, expansion, [0.4, 0.2, -0.3]);
    for (const v of st20.stress.flat()) expect(v).toBeCloseTo(0, 7);
    expect(st20.vonMises).toBeCloseTo(0, 7);

    // Same 4 x 1 x 1 geometry and six scalar supports on curvature: true hex8 (dense and sparse)
    const hex8Pts = HEX8_CORNERS.map(([x, y, z]) => [x * L, y, z]);
    for (const sparse of [false, true]) {
      const s8 = (sparse ? createSparseStructure : createStructure)({
        gravity: [0, 0, 0],
        nodes: hex8Pts.map((position, i) => ({
          position,
          fixed: [i === 0 || i === 3 || i === 4, i === 0, i === 0 || i === 3],
        })),
        elements: [
          {
            type: 'hexa',
            curvature: true,
            nodes: [0, 1, 2, 3, 4, 5, 6, 7],
            young: E,
            poisson: nu,
            density: 10,
          },
        ],
      });
      const t8 = (sparse ? createSparseThermal : createThermal)({
        nodes: hex8Pts.map((position) => ({ position, temperature: Tref + g * position[1]! })),
        elements: [
          {
            type: 'hexa',
            nodes: [0, 1, 2, 3, 4, 5, 6, 7],
            conductivity: 5,
            density: 10,
            specificHeat: 10,
          },
        ],
      });
      solveThermoelastic(s8, t8, expansion, { relativeTolerance: 1e-13 });
      expect(s8.displacement[3 * 1 + 1]).toBeCloseTo(-0.008, 11);
      for (let i = 0; i < hex8Pts.length; i++) {
        const ref = exactU(hex8Pts[i]!);
        for (let j = 0; j < 3; j++) expect(s8.displacement[3 * i + j]).toBeCloseTo(ref[j]!, 10);
      }
      const st8 = thermoelasticStress(s8, t8, 0, expansion, [0.4, 0.2, -0.3]);
      for (const v of st8.stress.flat()) expect(v).toBeCloseTo(0, 7);
      expect(st8.vonMises).toBeCloseTo(0, 7);
    }
  });

  it('matches analytical two-way Gough-Joule adiabatic modulus, cooling, Helmholtz energy conservation across elements and multi-iteration rollback', () => {
    // 1. Insulated 1D truss under rapid axial tension -> exact Gough-Joule cooling & adiabatic Young's modulus
    const T0 = 300;
    const rho = 1000;
    const cp = 500;
    const Ebar = 1e7;
    const alphaBar = 1e-3; // delta = T0 * E * alpha^2 / (rho * cp) = 300*1e7*1e-6 / 5e5 = 0.006
    const A = 1;
    const L = 1;
    const F = 1e5; // axial tension
    const expBar = { coefficient: alphaBar, referenceTemperature: T0 };

    const sBar = createStructure({
      gravity: [0, 0, 0],
      nodes: [
        { position: [0, 0, 0], fixed: [true, true, true] },
        { position: [L, 0, 0], fixed: [false, true, true], load: [F, 0, 0] },
      ],
      elements: [{ type: 'truss', nodes: [0, 1], area: A, young: Ebar, density: 1e-12 }],
    });
    const tBar = createThermal({
      nodes: [
        { position: [0, 0, 0], temperature: T0 },
        { position: [L, 0, 0], temperature: T0 },
      ],
      elements: [
        {
          type: 'truss',
          nodes: [0, 1],
          area: A,
          conductivity: 1e-12, // adiabatic (insulated)
          density: rho,
          specificHeat: cp,
        },
      ],
      capacityModel: 'lumped',
    });

    // Check dissipation helper directly first
    const vel = new Float64Array([0, 0, 0, 2, 0, 0]);
    const qGJ = thermoelasticDissipation(sBar, tBar, vel, expBar, T0);
    // q_0 = q_1 = -0.5 * T0 * E * A * alpha * (2 / L) = -300 * 1e7 * 1e-3 = -3e6 W
    expect(qGJ[0]).toBeCloseTo(-3e6, 4);
    expect(qGJ[1]).toBeCloseTo(-3e6, 4);

    // Take one quasi-static two-way backward-Euler step (negligible inertia & conductivity)
    const stepRep = stepThermoelastic(sBar, tBar, 1.0, expBar, {
      coupling: 'two-way',
      absoluteTemperature: T0,
      maxCouplingIterations: 40,
      couplingTolerance: 1e-12,
    });
    expect(stepRep.couplingIterations).toBeGreaterThan(1);
    const Ead = Ebar * (1 + (T0 * Ebar * alphaBar * alphaBar) / (rho * cp));
    const expectedU = (F * L) / (Ead * A);
    const expectedDT = -(T0 * Ebar * alphaBar * (expectedU / L)) / (rho * cp);
    expect(sBar.displacement[3]).toBeCloseTo(expectedU, 8);
    expect(tBar.temperature[0]! - T0).toBeCloseTo(expectedDT, 6);
    expect(tBar.temperature[1]! - T0).toBeCloseTo(expectedDT, 6);

    // 2. Insulated 3D undamped coupled oscillators (tet4, tet10, hex8, hex20; dense and sparse)
    // with Crank-Nicolson + Implicit Midpoint: discrete Helmholtz free energy
    // Psi = 0.5*v^T M v + 0.5*u^T K u + 0.5/T0 * theta^T C theta must be conserved!
    const oscCases = [
      {
        name: 'tet4',
        positions: TET10_CORNERS.map((p) => [...p]),
        sEl: {
          type: 'tetra' as const,
          nodes: [0, 1, 2, 3],
          young: 1000,
          poisson: 0.25,
          density: 10,
        },
        tEl: {
          type: 'tetra' as const,
          nodes: [0, 1, 2, 3],
          conductivity: 1e-12,
          density: 10,
          specificHeat: 20,
        },
        capacityModel: 'consistent' as const,
        movingMask: (p: readonly number[]) => p[0]! > 0,
      },
      {
        name: 'tet10',
        positions: tet10Positions(),
        sEl: {
          type: 'tetra' as const,
          order: 2 as const,
          nodes: Array.from({ length: 10 }, (_, i) => i),
          young: 1000,
          poisson: 0.25,
          density: 10,
        },
        tEl: {
          type: 'tetra' as const,
          order: 2 as const,
          nodes: Array.from({ length: 10 }, (_, i) => i),
          conductivity: 1e-12,
          density: 10,
          specificHeat: 20,
        },
        capacityModel: undefined,
        movingMask: (p: readonly number[]) => p[0]! > 0,
      },
      {
        name: 'hex8',
        positions: HEX8_CORNERS.map((p) => [...p]),
        sEl: {
          type: 'hexa' as const,
          nodes: [0, 1, 2, 3, 4, 5, 6, 7],
          young: 1000,
          poisson: 0.25,
          density: 10,
        },
        tEl: {
          type: 'hexa' as const,
          nodes: [0, 1, 2, 3, 4, 5, 6, 7],
          conductivity: 1e-12,
          density: 10,
          specificHeat: 20,
        },
        capacityModel: 'consistent' as const,
        movingMask: (p: readonly number[]) => p[0]! > 0,
      },
      {
        name: 'hex20',
        positions: hex20Positions(),
        sEl: {
          type: 'hexa' as const,
          order: 2 as const,
          nodes: Array.from({ length: 20 }, (_, i) => i),
          young: 1000,
          poisson: 0.25,
          density: 10,
        },
        tEl: {
          type: 'hexa' as const,
          order: 2 as const,
          nodes: Array.from({ length: 20 }, (_, i) => i),
          conductivity: 1e-12,
          density: 10,
          specificHeat: 20,
        },
        capacityModel: undefined,
        movingMask: (p: readonly number[]) => p[0]! > 0,
      },
    ];

    const expOsc = { coefficient: 5e-3, referenceTemperature: T0 };
    for (const c of oscCases) {
      for (const sparse of [false, true]) {
        const s = (sparse ? createSparseStructure : createStructure)({
          gravity: [0, 0, 0],
          nodes: c.positions.map((position) => ({
            position,
            fixed: [position[0] === 0, true, true],
          })),
          elements: [c.sEl],
        });
        const t = (sparse ? createSparseThermal : createThermal)({
          nodes: c.positions.map((position) => ({ position, temperature: T0 })),
          elements: [c.tEl],
          ...(c.capacityModel !== undefined && { capacityModel: c.capacityModel }),
        });
        for (const [i, p] of c.positions.entries()) {
          if (c.movingMask(p)) s.velocity[3 * i] = 0.5 * p[0]!;
        }
        const totalFreeEnergy = () => {
          const se = structureEnergy(s);
          const th = thermalQuadraticEnergy(t, T0);
          return { ke: se.kinetic, pe: se.elastic, th, total: se.kinetic + se.elastic + th };
        };

        const e0 = totalFreeEnergy();
        // First step is pure extension -> sensible heat must drop (cooling)
        stepThermoelastic(s, t, 0.01, expOsc, {
          coupling: 'two-way',
          thermalIntegrator: 'crank-nicolson',
          structureIntegrator: 'implicit-midpoint',
          absoluteTemperature: T0,
          maxCouplingIterations: 40,
          couplingTolerance: 1e-12,
          structure: { relativeTolerance: 1e-13 },
          thermal: { relativeTolerance: 1e-13 },
        });
        expect(thermalEnergy(t, T0)).toBeLessThan(0);

        for (let k = 0; k < 5; k++) {
          stepThermoelastic(s, t, 0.01, expOsc, {
            coupling: 'two-way',
            thermalIntegrator: 'crank-nicolson',
            structureIntegrator: 'implicit-midpoint',
            absoluteTemperature: T0,
            maxCouplingIterations: 40,
            couplingTolerance: 1e-12,
            structure: { relativeTolerance: 1e-13 },
            thermal: { relativeTolerance: 1e-13 },
          });
        }
        const e1 = totalFreeEnergy();
        expect(e1.th).toBeGreaterThan(1e-6);
        expect(e1.total).toBeCloseTo(e0.total, 6);

        // One-way step on the same setup with no heat input must leave temperatures at 300 K
        const sOne = (sparse ? createSparseStructure : createStructure)({
          gravity: [0, 0, 0],
          nodes: c.positions.map((position) => ({
            position,
            fixed: [position[0] === 0, true, true],
          })),
          elements: [c.sEl],
        });
        const tOne = (sparse ? createSparseThermal : createThermal)({
          nodes: c.positions.map((position) => ({ position, temperature: T0 })),
          elements: [c.tEl],
          ...(c.capacityModel !== undefined && { capacityModel: c.capacityModel }),
        });
        for (const [i, p] of c.positions.entries()) {
          if (c.movingMask(p)) sOne.velocity[3 * i] = 0.5 * p[0]!;
        }
        stepThermoelastic(sOne, tOne, 0.01, expOsc, {
          thermalIntegrator: 'crank-nicolson',
          structureIntegrator: 'implicit-midpoint',
        });
        for (const temp of tOne.temperature) expect(temp).toBeCloseTo(T0, 12);
      }
    }

    // 3. Multi-iteration atomic rollback when maxCouplingIterations = N - 1 (with N - 1 >= 2)
    const makeRollbackPair = () => {
      const s = createStructure({
        gravity: [0, 0, 0],
        nodes: HEX8_CORNERS.map((position) => ({
          position: [...position],
          fixed: [position[0] === 0, true, true],
        })),
        elements: [
          {
            type: 'hexa',
            nodes: [0, 1, 2, 3, 4, 5, 6, 7],
            young: 1000,
            poisson: 0.25,
            density: 10,
          },
        ],
      });
      const t = createThermal({
        nodes: HEX8_CORNERS.map((position) => ({ position: [...position], temperature: T0 })),
        elements: [
          {
            type: 'hexa',
            nodes: [0, 1, 2, 3, 4, 5, 6, 7],
            conductivity: 1e-12,
            density: 10,
            specificHeat: 20,
          },
        ],
        capacityModel: 'consistent',
      });
      for (const i of [1, 2, 5, 6]) s.velocity[3 * i] = 0.5;
      return { s, t };
    };
    const orig = makeRollbackPair();
    const probe = makeRollbackPair();
    const stepOpts = {
      coupling: 'two-way' as const,
      thermalIntegrator: 'crank-nicolson' as const,
      structureIntegrator: 'implicit-midpoint' as const,
      absoluteTemperature: T0,
      maxCouplingIterations: 40,
      couplingTolerance: 1e-12,
    };
    const first = stepThermoelastic(orig.s, orig.t, 0.05, expOsc, stepOpts);
    expect(first.couplingIterations).toBeGreaterThan(1);
    stepThermoelastic(probe.s, probe.t, 0.05, expOsc, stepOpts);
    const secondProbe = stepThermoelastic(probe.s, probe.t, 0.05, expOsc, stepOpts);
    const requiredIters = secondProbe.couplingIterations!;
    expect(requiredIters - 1).toBeGreaterThanOrEqual(2);

    const snapshot = () => ({
      u: [...orig.s.displacement],
      v: [...orig.s.velocity],
      sReaction: [...orig.s.reaction],
      temp: [...orig.t.temperature],
      rate: [...orig.t.rate],
      tReaction: [...orig.t.reaction],
      sTime: orig.s.time,
      tTime: orig.t.time,
    });
    const before = snapshot();
    expect(() =>
      stepThermoelastic(orig.s, orig.t, 0.05, expOsc, {
        ...stepOpts,
        maxCouplingIterations: requiredIters - 1,
      })
    ).toThrow('converge');
    expect(snapshot()).toEqual(before);
  });

  it('requires positive finite absoluteTemperature in K for two-way coupling and dissipation, while one-way omits it', () => {
    for (const refTemp of [20, 300]) {
      const baseStructure = {
        gravity: [0, 0, 0] as const,
        nodes: [
          { position: [0, 0, 0], fixed: [true, true, true] as [boolean, boolean, boolean] },
          {
            position: [1, 0, 0],
            fixed: [false, true, true] as [boolean, boolean, boolean],
            load: [1e3, 0, 0] as [number, number, number],
          },
        ],
        elements: [{ type: 'truss' as const, nodes: [0, 1], area: 1, young: 1e6, density: 1 }],
      };
      const baseThermal = {
        nodes: [
          { position: [0, 0, 0], temperature: refTemp },
          { position: [1, 0, 0], temperature: refTemp },
        ],
        elements: [
          {
            type: 'truss' as const,
            nodes: [0, 1],
            area: 1,
            conductivity: 1,
            density: 100,
            specificHeat: 100,
          },
        ],
      };
      const baseExpansion = { coefficient: 1e-4, referenceTemperature: refTemp };

      // One-way must work without absoluteTemperature
      for (const create of [createThermoelastic, createSparseThermoelastic]) {
        const oneWay = create({
          structure: baseStructure,
          thermal: baseThermal,
          expansion: baseExpansion,
        });
        expect(oneWay.coupling).toBe('one-way');
        expect(oneWay.absoluteTemperature).toBeUndefined();
        stepThermoelastic(oneWay, 0.1);
      }
      for (const type of ['thermoelastic', 'sparse-thermoelastic'] as const) {
        const loaded = loadContinuum(
          serializeContinuum(
            {
              version: 1,
              type,
              options: {
                structure: baseStructure,
                thermal: baseThermal,
                expansion: baseExpansion,
              },
            },
            'json'
          ),
          'json'
        );
        if (loaded.type !== 'thermoelastic' && loaded.type !== 'sparse-thermoelastic')
          throw new Error('Expected thermoelastic model');
        stepThermoelastic(loaded, 0.1);
      }

      // Two-way factories, scenarios, direct stepping, and thermoelasticDissipation must reject missing, 0, negative, NaN
      const invalidValues: (number | undefined)[] = [undefined, 0, -10, Number.NaN];
      for (const bad of invalidValues) {
        const badOpt = bad === undefined ? {} : { absoluteTemperature: bad };
        for (const create of [createThermoelastic, createSparseThermoelastic]) {
          expect(() =>
            create({
              structure: baseStructure,
              thermal: baseThermal,
              expansion: baseExpansion,
              coupling: 'two-way',
              ...badOpt,
            })
          ).toThrow(/absoluteTemperature/i);
        }
        for (const type of ['thermoelastic', 'sparse-thermoelastic'] as const) {
          const rawScenario = {
            version: 1 as const,
            type,
            options: {
              structure: baseStructure,
              thermal: baseThermal,
              expansion: baseExpansion,
              coupling: 'two-way' as const,
              ...badOpt,
            },
          };
          expect(() => serializeContinuum(rawScenario, 'json')).toThrow(/absoluteTemperature/i);
          if (!Number.isNaN(bad)) {
            expect(() => loadContinuum(JSON.stringify(rawScenario), 'json')).toThrow(
              /absoluteTemperature/i
            );
          }
        }
        const s = createStructure(baseStructure);
        const t = createThermal(baseThermal);
        expect(() =>
          stepThermoelastic(s, t, 0.1, baseExpansion, {
            coupling: 'two-way',
            ...badOpt,
          })
        ).toThrow(/absoluteTemperature/i);
        const vel = new Float64Array([0, 0, 0, 1, 0, 0]);
        expect(() =>
          (thermoelasticDissipation as unknown as (...args: unknown[]) => unknown)(
            s,
            t,
            vel,
            baseExpansion,
            ...(bad === undefined ? [] : [bad])
          )
        ).toThrow(/absoluteTemperature/i);
      }
    }
  });

  it('round-trips createThermoelastic and createSparseThermoelastic through JSON and YAML and uses stored coupling settings on stepThermoelastic', () => {
    const Tinit = 290;
    const T0 = 300;
    const Ebar = 1e7;
    const alphaBar = 1e-3;
    const A = 1;
    const L = 1;
    const F = 1e5;
    const rho = 1000;
    const cp = 500;
    const Ead = Ebar * (1 + (T0 * Ebar * alphaBar * alphaBar) / (rho * cp));
    const expectedU = (F * L) / (Ead * A);
    const expectedDT = -(T0 * Ebar * alphaBar * (expectedU / L)) / (rho * cp);
    const wrongTrefEad = Ebar * (1 + (Tinit * Ebar * alphaBar * alphaBar) / (rho * cp));
    const wrongTrefU = (F * L) / (wrongTrefEad * A);

    const makeOptions = (coupling: 'one-way' | 'two-way') => ({
      structure: {
        gravity: [0, 0, 0] as [number, number, number],
        nodes: [
          { position: [0, 0, 0], fixed: [true, true, true] as [boolean, boolean, boolean] },
          {
            position: [L, 0, 0],
            fixed: [false, true, true] as [boolean, boolean, boolean],
            load: [F, 0, 0] as [number, number, number],
          },
        ],
        elements: [{ type: 'truss' as const, nodes: [0, 1], area: A, young: Ebar, density: 1e-12 }],
      },
      thermal: {
        nodes: [
          { position: [0, 0, 0], temperature: Tinit },
          { position: [L, 0, 0], temperature: Tinit },
        ],
        elements: [
          {
            type: 'truss' as const,
            nodes: [0, 1],
            area: A,
            conductivity: 1e-12,
            density: rho,
            specificHeat: cp,
          },
        ],
        capacityModel: 'lumped' as const,
      },
      expansion: { coefficient: alphaBar, referenceTemperature: Tinit },
      coupling,
      ...(coupling === 'two-way' ? { absoluteTemperature: T0 } : {}),
    });

    for (const type of ['thermoelastic', 'sparse-thermoelastic'] as const) {
      const twoWayScenario: ContinuumScenario = {
        version: 1,
        type,
        options: makeOptions('two-way'),
      };
      for (const format of ['json', 'yaml'] as const) {
        const loaded = loadContinuum(serializeContinuum(twoWayScenario, format), format);
        expect(loaded.type).toBe(type);
        if (loaded.type !== 'thermoelastic' && loaded.type !== 'sparse-thermoelastic')
          throw new Error('Expected thermoelastic model');
        expect(loaded.coupling).toBe('two-way');
        expect(loaded.absoluteTemperature).toBe(T0);

        // Step the loaded model WITHOUT repeating coupling or absoluteTemperature
        const rep = stepThermoelastic(loaded, 1.0);
        expect(rep.couplingIterations).toBeGreaterThan(1);
        expect(loaded.structure.displacement[3]).toBeCloseTo(expectedU, 8);
        expect(Math.abs(loaded.structure.displacement[3]! - wrongTrefU)).toBeGreaterThan(1e-6);
        expect(loaded.thermal.temperature[0]).toBeCloseTo(Tinit + expectedDT, 6);
        expect(loaded.thermal.temperature[1]).toBeCloseTo(Tinit + expectedDT, 6);
      }

      // One-way model of the same setup gives displacement = F*L/(E*A) = 0.01 m and unchanged temperature 290 K
      const oneWayScenario: ContinuumScenario = {
        version: 1,
        type,
        options: makeOptions('one-way'),
      };
      const loadedOne = loadContinuum(serializeContinuum(oneWayScenario, 'json'), 'json');
      if (loadedOne.type !== 'thermoelastic' && loadedOne.type !== 'sparse-thermoelastic')
        throw new Error('Expected thermoelastic model');
      expect(loadedOne.coupling).toBe('one-way');
      stepThermoelastic(loadedOne, 1.0);
      expect(loadedOne.structure.displacement[3]).toBeCloseTo(0.01, 10);
      expect(loadedOne.thermal.temperature[0]).toBeCloseTo(Tinit, 12);
      expect(loadedOne.thermal.temperature[1]).toBeCloseTo(Tinit, 12);
    }

    // Direct factory functions also store coupling/absoluteTemperature and validate meshes immediately
    const direct = createThermoelastic(makeOptions('two-way'));
    const sparse = createSparseThermoelastic(makeOptions('two-way'));
    expect(direct.type).toBe('thermoelastic');
    expect(sparse.type).toBe('sparse-thermoelastic');
    for (const model of [direct, sparse]) {
      const rep = stepThermoelastic(model, 1.0);
      expect(rep.couplingIterations).toBeGreaterThan(1);
      expect(model.structure.displacement[3]).toBeCloseTo(expectedU, 8);
      expect(model.thermal.temperature[0]).toBeCloseTo(Tinit + expectedDT, 6);
    }
    expect(() =>
      createThermoelastic({
        structure: {
          gravity: [0, 0, 0],
          nodes: minimalSupports(
            HEX8_CORNERS.map((p) => [...p]),
            3
          ),
          elements: [
            {
              type: 'hexa',
              enhancedStrain: 'eas9',
              nodes: [0, 1, 2, 3, 4, 5, 6, 7],
              young: E,
              poisson: nu,
              density: 10,
            },
          ],
        },
        thermal: {
          nodes: HEX8_CORNERS.map((position) => ({ position: [...position], temperature: Tref })),
          elements: [
            {
              type: 'hexa',
              nodes: [0, 1, 2, 3, 4, 5, 6, 7],
              conductivity: 5,
              density: 10,
              specificHeat: 10,
            },
          ],
        },
        expansion,
      })
    ).toThrow('enhancedStrain');
  });
});
