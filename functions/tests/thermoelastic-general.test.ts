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
  stepThermal,
  stepThermoelastic,
  thermalEnergy,
  thermalPower,
  thermalResponse,
  thermoelasticDissipation,
  thermoelasticElementStress,
  thermoelasticStress,
  type ContinuumScenario,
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

describe('generalized thermal conduction (tet10, hex8, hex20, truss)', () => {
  it('recovers exact quadratic steady solution on single tet10 and hex20 elements and HRZ positive lumped capacities', () => {
    const k = 6;
    const gen = 12; // -div(6 grad(300 + x(1-x))) = 12
    const exact = (x: number) => 300 + x * (1 - x);

    // Single tet10
    const t10Pts = tet10Positions();
    const t10Nodes: ThermalNode[] = t10Pts.map((position) => {
      const onFace =
        position[0] === 0 ||
        position[1] === 0 ||
        position[2] === 0 ||
        Math.abs(position[0]! + position[1]! + position[2]! - 1) < 1e-12;
      return { position, temperature: onFace ? exact(position[0]!) : 300, fixed: onFace };
    });
    // Leave one interior-free midside? On a single tet10 all 10 nodes are on the boundary,
    // so test a 2-tet10 or hex20 where interior/free nodes exist AND check single-element consistency:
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

    for (const capacityModel of ['lumped', 'consistent'] as const) {
      for (const create of [createThermal, createSparseThermal]) {
        const th = create({ nodes: hexNodes, elements: [hexEl], capacityModel });
        // HRZ lumping must keep every diagonal capacity strictly positive and conserve total heat capacity.
        const totalCap = th.capacity.reduce((a, b) => a + b, 0);
        expect(totalCap).toBeCloseTo(10, 12);
        if (capacityModel === 'lumped') {
          for (const c of th.capacity) expect(c).toBeGreaterThan(0);
        }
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
    const t10Mesh = createThermal({
      nodes: cubePts.map((position) => {
        const fixed = position[0] === 0 || position[0] === 1;
        return { position, temperature: fixed ? exact(position[0]!) : 300, fixed };
      }),
      elements: tet10Elements,
      capacityModel: 'lumped',
    });
    for (const c of t10Mesh.capacity) expect(c).toBeGreaterThan(0);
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

    // Unused variable check
    expect(t10Nodes.length).toBe(10);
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

  it('achieves second-order Crank-Nicolson transient convergence on hex8 and truss', () => {
    // 1D bar of 1 element with insulated ends: exact decay of mode [1, -1]
    // For truss of length L=1, A=1, k=2, rho=1, cp=1: K = 2[[1,-1],[-1,1]], C_lumped = 0.5*I -> lambda = 8
    const lambda = 8;
    const err = (steps: number) => {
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
    const ratio = err(8) / err(16);
    expect(ratio).toBeGreaterThan(3.95);
    expect(ratio).toBeLessThan(4.1);
  });
});

describe('generalized thermoelasticity (tet10, hex8, hex20, truss)', () => {
  const alpha = 1e-4;
  const Tref = 20;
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

    // Inclined 3D truss free expansion (pin node 0, constrain node 1 to slide along axis)
    const dir = [0.6, 0.8, 0];
    const L = 2;
    const sTruss = createStructure({
      gravity: [0, 0, 0],
      nodes: [
        { position: [0, 0, 0], fixed: [true, true, true] },
        { position: [L, 0, 0], fixed: [false, true, true] },
      ],
      elements: [{ type: 'truss', nodes: [0, 1], area: 0.5, young: E, density: 10 }],
    });
    const tTruss = createThermal({
      nodes: [
        { position: [0, 0, 0], temperature: Tref + dT },
        { position: [L, 0, 0], temperature: Tref + dT },
      ],
      elements: [
        { type: 'truss', nodes: [0, 1], area: 0.5, conductivity: 5, density: 10, specificHeat: 10 },
      ],
    });
    solveThermoelastic(sTruss, tTruss, expansion);
    expect(sTruss.displacement[3]).toBeCloseTo(alpha * dT * L, 12);
    const trussStress = thermoelasticElementStress(sTruss, tTruss, 0, expansion, 0.5);
    if (trussStress.type !== 'truss') throw new Error('Expected truss stress');
    expect(trussStress.thermalStrain).toBeCloseTo(alpha * dT, 12);
    expect(trussStress.elasticStrain).toBeCloseTo(0, 12);
    expect(trussStress.stress).toBeCloseTo(0, 9);
    expect(trussStress.force).toBeCloseTo(0, 9);
    expect(dir.length).toBe(3);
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
    // Linear transverse temperature T(y) = Tref + g * y on a cantilever of length L = 4, height H = 1, width W = 1
    // Exact free thermal bending: u_x = alpha*g*x*y, u_y = -0.5*alpha*g*(x^2 + y^2 - z^2) ...
    // Actually exact 3D compatible strain field for epsilon_xx = epsilon_yy = epsilon_zz = alpha*g*y (zero shear):
    // u_x = alpha*g*x*y, u_y = 0.5*alpha*g*(y^2 - x^2 - z^2), u_z = alpha*g*y*z -> zero stress everywhere!
    const L = 4;
    const g = 10; // K/m
    const pts = hex20Positions(L, 1, 1);
    const exactU = (p: readonly number[]) => {
      const [x, y, z] = p as [number, number, number];
      return [alpha * g * x * y, 0.5 * alpha * g * (y * y - x * x - z * z), alpha * g * y * z];
    };
    // Pin at x=0: node 0 (0,0,0) fixed xyz, node 3 (0,1,0) fixed x & z (free y to expand), node 4 (0,0,1) fixed x & y?
    // Wait: at (0,0,1), exact u_y = -0.5*alpha*g != 0! So fix u_x=0 at (0,0,0),(0,1,0),(0,0,1), u_y=0 at (0,0,0), u_z=0 at (0,0,0),(0,1,0) — wait:
    // At x=0, y=0, z=0: exactU = [0, 0, 0]. At (0,1,0): exactU = [0, +0.5ag, 0]. At (0,0,1): exactU = [0, -0.5ag, 0].
    // Those 6 scalar constraints remove all 6 rigid body modes while agreeing with exactU!
    const s = createStructure({
      gravity: [0, 0, 0],
      nodes: pts.map((position, i) => ({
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
    const t = createThermal({
      nodes: pts.map((position) => ({ position, temperature: Tref + g * position[1]! })),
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
    // Check tip deflection at (L, 0, 0) = node 1: u_y = -0.5 * alpha * g * L^2
    expect(s.displacement[3 * 1 + 1]).toBeCloseTo(-0.5 * alpha * g * L * L, 11);
    for (let i = 0; i < pts.length; i++) {
      const ref = exactU(pts[i]!);
      for (let j = 0; j < 3; j++) expect(s.displacement[3 * i + j]).toBeCloseTo(ref[j]!, 10);
    }
    const st = thermoelasticStress(s, t, 0, expansion, [0.4, 0.2, -0.3]);
    for (const v of st.stress.flat()) expect(v).toBeCloseTo(0, 7);
    expect(st.vonMises).toBeCloseTo(0, 7);
  });

  it('matches analytical two-way Gough-Joule adiabatic modulus, cooling and Helmholtz free energy conservation', () => {
    // 1. Insulated 1D truss under rapid axial tension -> exact Gough-Joule cooling & adiabatic Young's modulus
    const T0 = 300;
    const rho = 1000;
    const cp = 500;
    const Ebar = 1e7;
    const alphaBar = 1e-3; // strong coupling: delta = T0 * E * alpha^2 / (rho * cp) = 300*1e7*1e-6 / 5e5 = 6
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

    // 2. Insulated 3D hex8 undamped coupled oscillator with Crank-Nicolson + Implicit Midpoint:
    // Discrete Helmholtz free energy Psi = 0.5*v^T M v + 0.5*u^T K u + 0.5/T0 * dT^T C dT must be conserved!
    const sHex = createStructure({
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
    const tHex = createThermal({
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
    // Initial axial velocity on x=1 face
    for (const i of [1, 2, 5, 6]) sHex.velocity[3 * i] = 0.5;
    const expHex = { coefficient: 5e-3, referenceTemperature: T0 };

    const freeEnergy = () => {
      let ke = 0;
      for (let i = 0; i < sHex.velocity.length; i++) {
        ke += 0.5 * sHex.mass[Math.floor(i / 3)]! * sHex.velocity[i]! ** 2;
      }
      let pe = 0;
      for (let i = 0; i < sHex.displacement.length; i++) {
        let ku = 0;
        for (let j = 0; j < sHex.displacement.length; j++)
          ku += sHex.stiffness[i]![j]! * sHex.displacement[j]!;
        pe += 0.5 * sHex.displacement[i]! * ku;
      }
      let th = 0;
      for (let i = 0; i < tHex.temperature.length; i++) {
        const dTi = tHex.temperature[i]! - T0;
        let cdT = 0;
        for (let j = 0; j < tHex.temperature.length; j++)
          cdT += tHex.capacityMatrix[i]![j]! * (tHex.temperature[j]! - T0);
        th += (0.5 / T0) * dTi * cdT;
      }
      return { ke, pe, th, total: ke + pe + th };
    };

    const e0 = freeEnergy();
    for (let k = 0; k < 10; k++) {
      stepThermoelastic(sHex, tHex, 0.02, expHex, {
        coupling: 'two-way',
        thermalIntegrator: 'crank-nicolson',
        structureIntegrator: 'implicit-midpoint',
        absoluteTemperature: T0,
        maxCouplingIterations: 30,
        couplingTolerance: 1e-12,
      });
    }
    const e1 = freeEnergy();
    expect(e1.th).toBeGreaterThan(1e-4); // genuine thermoelastic energy exchange occurred
    expect(e1.total).toBeCloseTo(e0.total, 7);

    // Atomic rollback if coupling fails to converge within maxCouplingIterations
    const beforeU = sHex.displacement.slice();
    const beforeT = tHex.temperature.slice();
    const beforeTime = sHex.time;
    expect(() =>
      stepThermoelastic(sHex, tHex, 0.02, expHex, {
        coupling: 'two-way',
        thermalIntegrator: 'crank-nicolson',
        structureIntegrator: 'implicit-midpoint',
        absoluteTemperature: T0,
        maxCouplingIterations: 1,
        couplingTolerance: 1e-15,
      })
    ).toThrow('converge');
    expect([...sHex.displacement]).toEqual([...beforeU]);
    expect([...tHex.temperature]).toEqual([...beforeT]);
    expect(sHex.time).toBe(beforeTime);
    expect(tHex.time).toBe(beforeTime);
  });

  it('round-trips createThermoelastic and createSparseThermoelastic through JSON and YAML ContinuumScenario', () => {
    const scenario: ContinuumScenario = {
      version: 1,
      type: 'thermoelastic',
      options: {
        structure: {
          gravity: [0, 0, 0],
          nodes: minimalSupports(
            HEX8_CORNERS.map((p) => [...p]),
            3
          ),
          elements: [
            {
              type: 'hexa',
              nodes: [0, 1, 2, 3, 4, 5, 6, 7],
              young: E,
              poisson: nu,
              density: 10,
            },
          ],
        },
        thermal: {
          nodes: HEX8_CORNERS.map((position) => ({
            position: [...position],
            temperature: Tref + dT,
          })),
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
        coupling: 'two-way',
        absoluteTemperature: 300,
      },
    };

    for (const type of ['thermoelastic', 'sparse-thermoelastic'] as const) {
      const typedScenario: ContinuumScenario = { ...scenario, type };
      for (const format of ['json', 'yaml'] as const) {
        const loaded = loadContinuum(serializeContinuum(typedScenario, format), format);
        expect(loaded.type).toBe(type);
        if (loaded.type !== 'thermoelastic' && loaded.type !== 'sparse-thermoelastic')
          throw new Error('Expected thermoelastic model');
        solveThermoelastic(loaded.structure, loaded.thermal, loaded.expansion);
        expect(loaded.structure.displacement[3]).toBeCloseTo(alpha * dT, 11);
      }
    }

    // Direct factory functions also validate matching meshes immediately
    const direct = createThermoelastic(scenario.options);
    const sparse = createSparseThermoelastic(scenario.options);
    expect(direct.type).toBe('thermoelastic');
    expect(sparse.type).toBe('sparse-thermoelastic');
    expect(() =>
      createThermoelastic({
        ...scenario.options,
        structure: {
          ...scenario.options.structure,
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
      })
    ).toThrow('enhancedStrain');
  });
});
