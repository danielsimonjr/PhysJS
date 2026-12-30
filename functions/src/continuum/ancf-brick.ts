/** Fully parameterized 3843 volume cells. Exterior faces share the 96
 * cell DOFs, including the off-face terms in material spin and couples. */
import type { AncfShellOptions, AncfShellNode, AncfShell, SparseAncfShell } from './ancf-shell';
import { fields, scalar, finite, vector } from './common';
import { absoluteNodes } from './ancf-system';
import { cross, blend } from './ancf-beam-kinematics';
import { inner } from './shell-distance';
import { prepareLayers, type AncfBeamOrthotropy } from './ancf-beam-material';
import {
  shellCoordinates,
  shellJacobian,
  shellInertia,
  shellPoints,
  shellStation,
  type AncfShellPanel,
  type ShellGeometry,
} from './ancf-shell-element';
import {
  boundary,
  type AncfBrickBoundary,
  type BrickDimensions,
  brickShape,
} from './ancf-brick-shape';
import { prepareShellContact, attachShellPatches } from './ancf-shell-contact';
import { prepareShellSurfaces } from './ancf-shell-surface';
export type { AncfBrickBoundary } from './ancf-brick-shape';

export type AncfBrickNode = AncfShellNode;
export type AncfBrickElement = {
  /** A–D counterclockwise from (−,−) on the lower face, E–H above. */
  readonly nodes: readonly number[];
  readonly lengthX: number;
  readonly lengthY: number;
  readonly lengthZ: number;
  readonly density: number;
  readonly alphaDamp?: number;
  /** Local reference chart and exact mass by default. Chrono 10 uses world axes and 4³ inertia quadrature. */
  readonly formulation?: 'chrono-10' | 'section';
  /** Additional rotation of the material basis as a unit [w,x,y,z] quaternion. */
  readonly materialRotation?: readonly number[];
  /** Either 4³ (Chrono standard) or 7³ material stations. */
  readonly integration?: 'standard' | 'full';
} & (
  | { readonly young: number; readonly poisson: number; readonly orthotropic?: never }
  | { readonly orthotropic: AncfBeamOrthotropy; readonly young?: never; readonly poisson?: never }
);
export interface AncfBrickOptions extends Omit<
  AncfShellOptions,
  'family' | 'elements' | 'loadAssembly'
> {
  readonly family: '3843';
  readonly bricks: readonly AncfBrickElement[];
}
export interface AncfBrickCell extends AncfShellPanel {
  readonly family: '3843';
  readonly lengthZ: number;
}
type State = {
  readonly family: '3843';
  readonly bricks: readonly AncfBrickCell[];
  readonly dofsPerNode: 12;
};
export type AncfBrick = AncfShell & State;
export type SparseAncfBrick = SparseAncfShell & State;
const axes = [0, 1, 2];
type Model = AncfShell | SparseAncfShell;

function chart(e: AncfBrickElement, index: number, count: number) {
  fields('ANCF brick', e, [
    'nodes',
    'lengthX',
    'lengthY',
    'lengthZ',
    'density',
    'alphaDamp',
    'formulation',
    'integration',
    'young',
    'poisson',
    'orthotropic',
    'materialRotation',
  ]);
  const {
    nodes,
    lengthX,
    lengthY,
    lengthZ,
    formulation = 'section',
    integration = 'standard',
    ...material
  } = e;
  if (
    !Array.isArray(nodes) ||
    nodes.length !== 8 ||
    new Set(nodes).size !== 8 ||
    !Array.from(nodes).every((i) => Number.isSafeInteger(i) && i >= 0 && i < count)
  )
    throw new RangeError('Expected eight distinct ANCF brick nodes');
  if (formulation !== 'chrono-10' && formulation !== 'section')
    throw new TypeError('Unknown ANCF brick formulation');
  if (integration !== 'standard' && integration !== 'full')
    throw new TypeError('Unknown ANCF brick integration');
  const dims: BrickDimensions = [
    scalar('lengthX', lengthX),
    scalar('lengthY', lengthY),
    scalar('lengthZ', lengthZ),
  ];
  const layer = prepareLayers({ nodes, width: lengthY, height: lengthZ, ...material }).layers[0]!;
  const geometry: ShellGeometry = {
    family: '3843',
    lengthX,
    lengthY,
    thickness: lengthZ,
    midsurfaceOffset: 0,
    formulation,
    integration,
  };
  const faces = Array.from({ length: 6 }, (_, face) => boundary(index, face, dims));
  return { nodes: nodes.slice(), layer, geometry, faces };
}

type Chart = ReturnType<typeof chart>;
function exterior(cells: Chart[]) {
  const faces = new Map<string, { face: AncfBrickBoundary; nodes: number[]; interior: boolean }>();
  for (const cell of cells)
    for (const face of cell.faces) {
      const ids = face.corners.map((i) => cell.nodes[i]!);
      const key = ids
        .slice()
        .sort((a, b) => a - b)
        .join(',');
      const other = faces.get(key);
      if (!other) {
        faces.set(key, { face, nodes: ids, interior: false });
        continue;
      }
      // All incident cells use a common material chart at a shared node.
      // The shared face must be traversed in the opposite sense with the
      // same dimensions, so both displacement traces agree exactly.
      const start = other.nodes.indexOf(ids[0]!);
      const compatible =
        start === 0 &&
        ids.every((n, i) => n === other.nodes[(4 - i) % 4]) &&
        face.face === (other.face.face ^ 1) &&
        face.axes.slice(0, 2).every((k) => face.dimensions[k] === other.face.dimensions[k]);
      if (other.interior || !compatible)
        throw new RangeError('Incompatible or nonmanifold ANCF brick face');
      other.interior = true;
    }
  const outside = Array.from(faces.values()).filter((f) => !f.interior);
  if (!outside.length) throw new RangeError('ANCF brick mesh has no boundary');
  return outside;
}

export function initializeBrick(
  options: AncfBrickOptions,
  sparse: boolean
): Omit<AncfBrick, 'type'> {
  fields('ANCF brick mesh', options, [
    'family',
    'nodes',
    'bricks',
    'gravity',
    'damping',
    'surfaceLoads',
    'sphereContact',
  ]);
  const { nodes, bricks: input, sphereContact: contact } = options;
  if (!Array.isArray(nodes) || nodes.length < 8 || (!sparse && nodes.length > 128))
    throw new RangeError(
      'Expected at least eight ANCF brick nodes and at most 128 for dense assembly'
    );
  if (!Array.isArray(input) || !input.length) throw new RangeError('Expected ANCF bricks');
  const sections = Array.from(input, (e: AncfBrickElement, i) => chart(e, i, nodes.length));
  const faces = exterior(sections);
  const size = 12 * nodes.length;
  const probes =
    contact === undefined ? undefined : prepareShellContact(contact, size, faces.length, '3843');
  if (probes?.zeta) throw new RangeError('Use zeta zero on a brick boundary');
  if (!sparse && size + 6 * (probes?.spheres.length ?? 0) > 1536)
    throw new RangeError('Dense ANCF brick mesh accepts at most 1536 coordinates');
  const build = absoluteNodes(
    options,
    ['position', 'gradientX', 'gradientY', 'gradientZ'],
    'brick',
    probes?.spheres
  );
  const bricks: AncfBrickCell[] = sections.map(({ nodes, geometry, layer }) => {
    const dofs = nodes.flatMap((i) => Array.from({ length: 12 }, (_, j) => 12 * i + j));
    const initial = shellCoordinates(build.rest, dofs),
      depth = [-geometry.thickness / 2, geometry.thickness / 2] as const;
    const determinant = shellJacobian(geometry, initial, depth);
    const cell: AncfBrickCell = {
      ...geometry,
      family: '3843',
      lengthZ: geometry.thickness,
      nodes,
      dofs,
      initial,
      depth,
      determinant,
      layers: [layer],
      points: shellPoints(geometry, initial, layer),
    };
    build.addMass(dofs, shellInertia(cell));
    return cell;
  });
  const elements: AncfShellPanel[] = faces.map(({ face, nodes }) => {
    const cell = bricks[face.brick]!;
    return {
      ...cell,
      boundary: face,
      nodes,
      lengthX: face.dimensions[face.axes[0]]!,
      lengthY: face.dimensions[face.axes[1]]!,
      thickness: 0,
      depth: [0, 0],
      points: [],
    };
  });
  const surfaces = prepareShellSurfaces(
    {
      nodes,
      elements: elements.map(({ nodes, lengthX, lengthY }) => ({
        nodes,
        lengthX,
        lengthY,
        layers: [],
      })),
      ...(options.surfaceLoads !== undefined && { surfaceLoads: options.surfaceLoads }),
    },
    elements
  );
  return {
    ...build.finish(),
    family: '3843' as const,
    dofsPerNode: 12 as const,
    shellNodes: nodes.length,
    bricks,
    elements,
    ...surfaces,
    ...(probes && { sphereContact: attachShellPatches(probes, elements) }),
  };
}
export function brickLocation(s: Model, index: number, xi: number, eta: number, zeta: number) {
  const cell = s.bricks?.[index];
  if (!Number.isSafeInteger(index) || !cell) throw new RangeError('Invalid ANCF brick index');
  for (const x of [xi, eta, zeta])
    if (Math.abs(scalar('natural coordinate', x, 'finite')) > 1)
      throw new RangeError('Point outside ANCF brick');
  const z = zeta * 0.5 * cell.thickness,
    layer = cell.layers[0]!;
  const p = shellStation(cell, cell.initial, 0.5 * (xi + 1), 0.5 * (eta + 1), z, layer);
  return { e: cell, p, z, layer };
}
/** Index in elements, followerPressure and the contact and surface load lists.
 * An interior interface has no exposed face and returns undefined. */
export function ancfBrickFace(s: Model, brick: number, face: number) {
  if (
    !Number.isSafeInteger(brick) ||
    !s.bricks?.[brick] ||
    !Number.isSafeInteger(face) ||
    face < 0 ||
    face >= 6
  )
    throw new RangeError('Invalid ANCF brick or face');
  const index = s.elements.findIndex(
    (e) => e.boundary?.brick === brick && e.boundary.face === face
  );
  return index < 0 ? undefined : index;
}
/** Apply a world force and optional spatial couple by virtual translation
 * and half the spatial curl at a material point in the current configuration. */
export function ancfBrickPointLoad(
  s: Model,
  index: number,
  xi: number,
  eta: number,
  zeta: number,
  force: readonly number[],
  couple?: readonly number[]
) {
  const { e, p } = brickLocation(s, index, xi, eta, zeta);
  const f = vector('force', force),
    m = couple === undefined ? undefined : vector('couple', couple);
  const load = new Float64Array(s.rest.length);
  if (!m) {
    for (const [i, d] of e.dofs.entries()) load[d] = p.N[Math.floor(i / 3)]! * f[i % 3]!;
    return finite(load);
  }
  const du = shellCoordinates(finite(s.displacement), e.dofs);
  const q = e.initial.map((p, i) => p.map((x, k) => x + du[i]![k]!));
  shellJacobian(e, q, e.depth, e.determinant);
  const { dx, dy, dz } = brickShape(
    [e.lengthX, e.lengthY, e.lengthZ],
    [0.5 * (1 + xi), 0.5 * (1 + eta), 0.5 * (1 + zeta)]
  );
  const J = [dx, dy, dz].map((a) => blend(q, a));
  const adj = axes.map((i) => cross(J[(i + 1) % 3]!, J[(i + 2) % 3]!));
  const det = inner(J[0]!, adj[0]!);
  for (const [i, w] of p.N.entries()) {
    const spin = cross(m, blend(adj, [dx[i]!, dy[i]!, dz[i]!]));
    for (const k of axes) load[e.dofs[3 * i + k]!] = w * f[k]! + (0.5 * spin[k]!) / det;
  }
  return finite(load);
}
