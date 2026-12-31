/**
 * FMI 3.0 co-simulation bindings for PhysJS scenario subsystems:
 * wheeled, tracked and ray vehicles, hydraulic cylinders/rails/machines,
 * deformable SCM soil grids, SPH fluid couplings, shell tires and soft bodies.
 */

import { stepCoupledFluid, type FluidCouplingReport } from '../continuum/fluid-boundary';
import {
  setRayVehicleWheel,
  updateRayVehicle,
  type RayVehicleContact,
} from '../dynamics/ray-vehicle';
import { stepScenarioHydraulics } from '../hydraulic-step';
import { getHydraulicMotion } from '../hydraulics';
import { stepScenarioReduced } from '../multibody/scenario';
import type { LoadedScenario } from '../scenario';
import { applyShellTire } from '../shell-tire';
import { stepScenarioSoftBodies } from '../soft-scenario-step';
import { applySoil, soilSample, type SoilContact } from '../soil';
import {
  applyTrackedVehicle,
  type TrackedVehicleInput,
  type TrackedVehicleTelemetry,
} from '../tracks';
import { applyVehicle, type VehicleInput, type VehicleTelemetry } from '../vehicle';
import { getLinearVelocity, getPosition } from '../world/bodies';
import { step } from '../world/step';
import type { Fmi3Type, Fmi3Variable } from './description';

/** Expose a named wheeled, tracked or ray vehicle controller over FMI 3. */
export interface Fmi3ControllerPort {
  readonly name: string;
  readonly controller: string;
  /** Optional named scenario soil coupled to a wheeled controller's physical wheels. */
  readonly soil?: string;
}

/** Expose a named hydraulic cylinder actuator over FMI 3. */
export interface Fmi3HydraulicPort {
  readonly name: string;
  readonly hydraulic: string;
}

/** Expose the scenario's shared hydraulic rail and rotary machines over FMI 3. */
export interface Fmi3HydraulicRailPort {
  readonly name: string;
  readonly rail: true;
}

/** Optional fixed surface measurement probe on an exported soil grid. */
export interface Fmi3SoilProbe {
  readonly name: string;
  readonly x: number;
  readonly z: number;
}

/** Expose a named SCM soil grid, its footprints and optional probes over FMI 3. */
export interface Fmi3SoilPort {
  readonly name: string;
  readonly soil: string;
  readonly probes?: readonly Fmi3SoilProbe[];
}

/** Expose the scenario's SPH fluid coupling and rigid boundary reactions over FMI 3. */
export interface Fmi3FluidPort {
  readonly name: string;
  readonly fluid: true;
}

/** Expose a named deformable soft body's aggregate centre-of-mass kinematics over FMI 3. */
export interface Fmi3SoftBodyPort {
  readonly name: string;
  readonly softBody: string;
}

export type Fmi3SubsystemPort =
  | Fmi3ControllerPort
  | Fmi3HydraulicPort
  | Fmi3HydraulicRailPort
  | Fmi3SoilPort
  | Fmi3FluidPort
  | Fmi3SoftBodyPort;

/** SI unit definitions shared by rigid, reduced and subsystem FMI 3 exports. */
export const FMI3_UNITS: Readonly<Record<string, string>> = {
  s: 's="1"',
  m: 'm="1"',
  '1': '',
  'm/s': 'm="1" s="-1"',
  'm/s2': 'm="1" s="-2"',
  '1/s': 's="-1"',
  '1/s2': 's="-2"',
  rad: 'rad="1"',
  N: 'kg="1" m="1" s="-2"',
  'N.m': 'kg="1" m="2" s="-2"',
  'N.s': 'kg="1" m="1" s="-1"',
  Pa: 'kg="1" m="-1" s="-2"',
  J: 'kg="1" m="2" s="-2"',
};

export function isSubsystemPort(port: object): port is Fmi3SubsystemPort {
  return (
    'controller' in port ||
    'hydraulic' in port ||
    'rail' in port ||
    'soil' in port ||
    'fluid' in port ||
    'softBody' in port
  );
}

export function hasSubsystems(scene: LoadedScenario): boolean {
  return Boolean(
    scene.controllers.size ||
    scene.hydraulics.size ||
    scene.hydraulicRail ||
    scene.shellTires.size ||
    scene.softBodies.size ||
    scene.softClusters.size ||
    scene.soils.size ||
    scene.fluid
  );
}

export function requiresNonNegativeClock(scene: LoadedScenario): boolean {
  if (scene.reduced || scene.soils.size || scene.fluid) return true;
  for (const ctrl of scene.controllers.values()) if (ctrl.type === 'tracked') return true;
  return false;
}

export function syncSubsystemClocks(scene: LoadedScenario, time: number): void {
  for (const ctrl of scene.controllers.values()) {
    if (ctrl.type === 'tracked') ctrl.vehicle.time = time;
  }
  for (const s of scene.soils.values()) s.soil.time = time;
  if (scene.fluid) scene.fluid.fluid.time = time;
}

export function validateSubsystemCompatibility(scene: LoadedScenario): void {
  const owners: string[] = [];
  if (scene.hydraulics.size || scene.hydraulicRail) owners.push('hydraulics');
  if (scene.fluid) owners.push('fluid');
  if (scene.softBodies.size) owners.push('softBodies');
  if (scene.reduced) owners.push('reduced');
  if (owners.length > 1)
    throw new TypeError(
      'FMI export cannot combine multiple world-stepping subsystems: ' + owners.join(', ')
    );
}

interface WheeledBinding {
  readonly kind: 'wheeled';
  readonly name: string;
  readonly id: string;
  readonly soilId?: string;
  readonly wheelCount: number;
  readonly inertial: boolean;
  readonly throttle: number;
  readonly brake: number;
  readonly steering: number;
  readonly gear: number;
  readonly autoGear: number;
  readonly clutch?: number;
  readonly ignition?: number;
  readonly starter?: number;
  readonly diffLocks?: {
    readonly front?: number;
    readonly rear?: number;
    readonly center?: number;
  };
  readonly rpm: number;
  readonly engineTorque: number;
  readonly ratio: number;
  readonly wheels: readonly {
    readonly steering: number;
    readonly speed: number;
    readonly driveTorque: number;
    readonly normalLoad: number;
    readonly compression: number;
    readonly angularSpeed?: number;
    readonly angle?: number;
    readonly brakeTorque?: number;
  }[];
}

interface TrackedBinding {
  readonly kind: 'tracked';
  readonly name: string;
  readonly id: string;
  readonly throttle: number;
  readonly steering: number;
  readonly brake: number;
  readonly leftBrake: number;
  readonly rightBrake: number;
  readonly gyration?: number;
  readonly gear?: number;
  readonly autoGear?: number;
  readonly sides: readonly {
    readonly side: 'left' | 'right';
    readonly distance: number;
    readonly angularVelocity: number;
    readonly speed: number;
    readonly driveTorque: number;
    readonly brakeTorque: number;
    readonly traction: number;
    readonly normalLoad: number;
  }[];
  readonly rpm?: number;
  readonly engineTorque?: number;
  readonly ratio?: number;
}

interface RayVehicleBinding {
  readonly kind: 'rayVehicle';
  readonly name: string;
  readonly id: string;
  readonly wheels: readonly {
    readonly steering: number;
    readonly engineForce: number;
    readonly brake: number;
    readonly rotation: number;
    readonly suspensionLength: number;
    readonly suspensionForce: number;
    readonly grounded: number;
  }[];
}

interface HydraulicBinding {
  readonly kind: 'hydraulic';
  readonly name: string;
  readonly id: string;
  readonly command: number;
  readonly stroke: number;
  readonly speed: number;
  readonly force: number;
  readonly spool: number;
  readonly pistonPressure: number;
  readonly rodPressure: number;
  readonly throttlePressure?: number;
}

interface RailBinding {
  readonly kind: 'rail';
  readonly name: string;
  readonly command: number;
  readonly pressure: number;
  readonly spool: number;
  readonly machines: readonly {
    readonly id: string;
    readonly setting: number;
    readonly torque: number;
    readonly speed: number;
  }[];
}

interface SoilBinding {
  readonly kind: 'soil';
  readonly name: string;
  readonly id: string;
  readonly time: number;
  readonly activeCells: number;
  readonly maxSinkage: number;
  readonly maxRut: number;
  readonly totalNormalForce: number;
  readonly loads: readonly {
    readonly fx: number;
    readonly fy: number;
    readonly fz: number;
    readonly sinkage: number;
    readonly pressure: number;
  }[];
  readonly probes: readonly {
    readonly x: number;
    readonly z: number;
    readonly height: number;
    readonly sinkage: number;
    readonly rut: number;
    readonly pressure: number;
  }[];
}

interface FluidBinding {
  readonly kind: 'fluid';
  readonly name: string;
  readonly time: number;
  readonly boundaries: readonly {
    readonly fx: number;
    readonly fy: number;
    readonly fz: number;
    readonly tx: number;
    readonly ty: number;
    readonly tz: number;
  }[];
}

interface SoftBodyBinding {
  readonly kind: 'softBody';
  readonly name: string;
  readonly id: string;
  readonly comX: number;
  readonly comY: number;
  readonly comZ: number;
  readonly velX: number;
  readonly velY: number;
  readonly velZ: number;
  readonly kineticEnergy: number;
}

export type SubsystemBinding =
  | WheeledBinding
  | TrackedBinding
  | RayVehicleBinding
  | HydraulicBinding
  | RailBinding
  | SoilBinding
  | FluidBinding
  | SoftBodyBinding;

export interface SubsystemPlan {
  readonly bindings: readonly SubsystemBinding[];
  readonly starts: ReadonlyMap<number, number | boolean>;
  readonly wheeledSoils: ReadonlyMap<string, string>;
  readonly signature: readonly unknown[];
}

export interface SubsystemStepReports {
  readonly wheeled: Map<string, VehicleTelemetry>;
  readonly tracked: Map<string, TrackedVehicleTelemetry>;
  readonly ray: Map<string, readonly RayVehicleContact[]>;
  readonly hydraulics: Map<string, { readonly force: number }>;
  readonly rail?: { readonly pressure: number; readonly spool: number };
  readonly machines: Map<string, { readonly torque: number; readonly terminalSpeed: number }>;
  readonly soils: Map<string, readonly SoilContact[]>;
  readonly fluid?: FluidCouplingReport;
}

function addVar(
  variables: Fmi3Variable[],
  starts: Map<number, number | boolean>,
  name: string,
  causality: 'input' | 'output',
  type: Fmi3Type,
  unit: string | null,
  start?: number | boolean
): number {
  const reference = variables.length;
  const variability = type === 'Float64' ? 'continuous' : 'discrete';
  variables.push(
    Object.freeze({
      name,
      reference,
      causality,
      type,
      unit: type === 'Float64' ? unit : null,
      initial: causality === 'output' ? 'calculated' : null,
      variability,
      array: false,
    })
  );
  if (causality === 'input') starts.set(reference, start ?? (type === 'Boolean' ? false : 0));
  return reference;
}

function sanitizeSuffix(raw: string, used: Set<string>): string {
  const base = raw.replace(/[^a-zA-Z0-9_]/g, '_') || 'item';
  let candidate = /^[a-zA-Z_]/.test(base) ? base : '_' + base;
  let k = 1;
  while (used.has(candidate)) candidate = `${base}_${k++}`;
  used.add(candidate);
  return candidate;
}

export function buildSubsystemPlan(
  scene: LoadedScenario,
  ports: readonly Fmi3SubsystemPort[],
  variables: Fmi3Variable[],
  usedNames: Set<string>,
  validName: (name: string) => boolean
): SubsystemPlan {
  const starts = new Map<number, number | boolean>();
  const bindings: SubsystemBinding[] = [];
  const signature: unknown[] = [];
  const boundControllers = new Set<string>();
  const boundHydraulics = new Set<string>();
  const boundSoils = new Set<string>();
  const boundSoftBodies = new Set<string>();
  const wheeledSoils = new Map<string, string>();
  const soilUsedByVehicle = new Set<string>();
  let boundRail = false;
  let boundFluid = false;

  for (const port of ports) {
    const { name } = port;
    if (!validName(name) || name === 'time' || usedNames.has(name))
      throw new TypeError('invalid or repeated FMI port name ' + name);
    usedNames.add(name);

    if ('controller' in port) {
      const ctrl = scene.controllers.get(port.controller);
      if (!ctrl || boundControllers.has(port.controller))
        throw new RangeError('missing or duplicate FMI controller ' + port.controller);
      boundControllers.add(port.controller);
      if (port.soil !== undefined) {
        if (ctrl.type !== 'wheeled')
          throw new TypeError('soil port coupling is only supported on wheeled controllers');
        if (!ctrl.vehicle.struts)
          throw new RangeError('soil coupling requires physical suspension on wheeled controller');
        if (!scene.soils.has(port.soil) || soilUsedByVehicle.has(port.soil))
          throw new RangeError('missing or already coupled FMI soil ' + port.soil);
        wheeledSoils.set(port.controller, port.soil);
        soilUsedByVehicle.add(port.soil);
      }

      if (ctrl.type === 'wheeled') {
        const v = ctrl.vehicle;
        const wheelCount = v.state?.wheelSpeeds.length ?? 4;
        const inertial = v.state !== undefined;
        const throttle = addVar(variables, starts, `${name}.throttle`, 'input', 'Float64', '1', 0);
        const brake = addVar(variables, starts, `${name}.brake`, 'input', 'Float64', '1', 0);
        const steering = addVar(variables, starts, `${name}.steering`, 'input', 'Float64', '1', 0);
        const gear = addVar(variables, starts, `${name}.gear`, 'input', 'Int32', null, 1);
        const supportsAuto = Boolean(v.powertrain || v.shaftDrive);
        const autoGear = addVar(
          variables,
          starts,
          `${name}.autoGear`,
          'input',
          'Boolean',
          null,
          supportsAuto
        );
        const clutch =
          v.powertrain || v.shaftDrive?.options.lockupTorque !== undefined
            ? addVar(
                variables,
                starts,
                `${name}.clutch`,
                'input',
                'Float64',
                '1',
                v.powertrain ? 1 : 0
              )
            : undefined;
        const ignition = v.shaftDrive
          ? addVar(variables, starts, `${name}.ignition`, 'input', 'Boolean', null, true)
          : undefined;
        const starter = v.shaftDrive
          ? addVar(variables, starts, `${name}.starter`, 'input', 'Boolean', null, false)
          : undefined;
        const locksSpec = v.shaftDrive?.options.driveline;
        const diffLocks = locksSpec
          ? {
              ...(locksSpec.front?.lockingTorque !== undefined && {
                front: addVar(
                  variables,
                  starts,
                  `${name}.diffLock.front`,
                  'input',
                  'Float64',
                  '1',
                  0
                ),
              }),
              ...(locksSpec.rear?.lockingTorque !== undefined && {
                rear: addVar(
                  variables,
                  starts,
                  `${name}.diffLock.rear`,
                  'input',
                  'Float64',
                  '1',
                  0
                ),
              }),
              ...(locksSpec.centerLockingTorque !== undefined && {
                center: addVar(
                  variables,
                  starts,
                  `${name}.diffLock.center`,
                  'input',
                  'Float64',
                  '1',
                  0
                ),
              }),
            }
          : undefined;
        const rpm = addVar(variables, starts, `${name}.rpm`, 'output', 'Float64', '1');
        const engineTorque = addVar(
          variables,
          starts,
          `${name}.engineTorque`,
          'output',
          'Float64',
          'N.m'
        );
        const ratio = addVar(variables, starts, `${name}.ratio`, 'output', 'Float64', '1');
        const wheels = Array.from({ length: wheelCount }, (_, i) => ({
          steering: addVar(
            variables,
            starts,
            `${name}.wheel${i}.steering`,
            'output',
            'Float64',
            'rad'
          ),
          speed: addVar(variables, starts, `${name}.wheel${i}.speed`, 'output', 'Float64', 'm/s'),
          driveTorque: addVar(
            variables,
            starts,
            `${name}.wheel${i}.driveTorque`,
            'output',
            'Float64',
            'N.m'
          ),
          normalLoad: addVar(
            variables,
            starts,
            `${name}.wheel${i}.normalLoad`,
            'output',
            'Float64',
            'N'
          ),
          compression: addVar(
            variables,
            starts,
            `${name}.wheel${i}.compression`,
            'output',
            'Float64',
            'm'
          ),
          ...(inertial && {
            angularSpeed: addVar(
              variables,
              starts,
              `${name}.wheel${i}.angularSpeed`,
              'output',
              'Float64',
              '1/s'
            ),
            angle: addVar(variables, starts, `${name}.wheel${i}.angle`, 'output', 'Float64', 'rad'),
            brakeTorque: addVar(
              variables,
              starts,
              `${name}.wheel${i}.brakeTorque`,
              'output',
              'Float64',
              'N.m'
            ),
          }),
        }));
        bindings.push({
          kind: 'wheeled',
          name,
          id: port.controller,
          ...(port.soil !== undefined && { soilId: port.soil }),
          wheelCount,
          inertial,
          throttle,
          brake,
          steering,
          gear,
          autoGear,
          ...(clutch !== undefined && { clutch }),
          ...(ignition !== undefined && { ignition }),
          ...(starter !== undefined && { starter }),
          ...(diffLocks && Object.keys(diffLocks).length > 0 && { diffLocks }),
          rpm,
          engineTorque,
          ratio,
          wheels,
        });
        signature.push(['wheeled', name, port.controller, port.soil ?? null, wheelCount, inertial]);
      } else if (ctrl.type === 'tracked') {
        const v = ctrl.vehicle;
        const throttle = addVar(variables, starts, `${name}.throttle`, 'input', 'Float64', '1', 0);
        const steering = addVar(variables, starts, `${name}.steering`, 'input', 'Float64', '1', 0);
        const brake = addVar(variables, starts, `${name}.brake`, 'input', 'Float64', '1', 0);
        const leftBrake = addVar(
          variables,
          starts,
          `${name}.leftBrake`,
          'input',
          'Float64',
          '1',
          0
        );
        const rightBrake = addVar(
          variables,
          starts,
          `${name}.rightBrake`,
          'input',
          'Float64',
          '1',
          0
        );
        const gyration = v.options.driveline
          ? addVar(variables, starts, `${name}.gyration`, 'input', 'Boolean', null, false)
          : undefined;
        const gear = v.powertrain
          ? addVar(variables, starts, `${name}.gear`, 'input', 'Int32', null, 1)
          : undefined;
        const autoGear = v.powertrain
          ? addVar(variables, starts, `${name}.autoGear`, 'input', 'Boolean', null, true)
          : undefined;
        const sides = (['left', 'right'] as const).map((side) => ({
          side,
          distance: addVar(variables, starts, `${name}.${side}.distance`, 'output', 'Float64', 'm'),
          angularVelocity: addVar(
            variables,
            starts,
            `${name}.${side}.angularVelocity`,
            'output',
            'Float64',
            '1/s'
          ),
          speed: addVar(variables, starts, `${name}.${side}.speed`, 'output', 'Float64', 'm/s'),
          driveTorque: addVar(
            variables,
            starts,
            `${name}.${side}.driveTorque`,
            'output',
            'Float64',
            'N.m'
          ),
          brakeTorque: addVar(
            variables,
            starts,
            `${name}.${side}.brakeTorque`,
            'output',
            'Float64',
            'N.m'
          ),
          traction: addVar(variables, starts, `${name}.${side}.traction`, 'output', 'Float64', 'N'),
          normalLoad: addVar(
            variables,
            starts,
            `${name}.${side}.normalLoad`,
            'output',
            'Float64',
            'N'
          ),
        }));
        const rpm = v.powertrain
          ? addVar(variables, starts, `${name}.rpm`, 'output', 'Float64', '1')
          : undefined;
        const engineTorque = v.powertrain
          ? addVar(variables, starts, `${name}.engineTorque`, 'output', 'Float64', 'N.m')
          : undefined;
        const ratio = v.powertrain
          ? addVar(variables, starts, `${name}.ratio`, 'output', 'Float64', '1')
          : undefined;
        bindings.push({
          kind: 'tracked',
          name,
          id: port.controller,
          throttle,
          steering,
          brake,
          leftBrake,
          rightBrake,
          ...(gyration !== undefined && { gyration }),
          ...(gear !== undefined && { gear }),
          ...(autoGear !== undefined && { autoGear }),
          sides,
          ...(rpm !== undefined && { rpm }),
          ...(engineTorque !== undefined && { engineTorque }),
          ...(ratio !== undefined && { ratio }),
        });
        signature.push(['tracked', name, port.controller, !!v.options.driveline, !!v.powertrain]);
      } else {
        const car = ctrl.vehicle;
        const wheels = car.wheels.map((w, i) => ({
          steering: addVar(
            variables,
            starts,
            `${name}.wheel${i}.steering`,
            'input',
            'Float64',
            'rad',
            w.options.steering
          ),
          engineForce: addVar(
            variables,
            starts,
            `${name}.wheel${i}.engineForce`,
            'input',
            'Float64',
            'N',
            w.options.engineForce
          ),
          brake: addVar(
            variables,
            starts,
            `${name}.wheel${i}.brake`,
            'input',
            'Float64',
            'N.s',
            w.options.brake
          ),
          rotation: addVar(
            variables,
            starts,
            `${name}.wheel${i}.rotation`,
            'output',
            'Float64',
            'rad'
          ),
          suspensionLength: addVar(
            variables,
            starts,
            `${name}.wheel${i}.suspensionLength`,
            'output',
            'Float64',
            'm'
          ),
          suspensionForce: addVar(
            variables,
            starts,
            `${name}.wheel${i}.suspensionForce`,
            'output',
            'Float64',
            'N'
          ),
          grounded: addVar(
            variables,
            starts,
            `${name}.wheel${i}.grounded`,
            'output',
            'Boolean',
            null
          ),
        }));
        bindings.push({ kind: 'rayVehicle', name, id: port.controller, wheels });
        signature.push(['rayVehicle', name, port.controller, wheels.length]);
      }
    } else if ('hydraulic' in port) {
      const hyd = scene.hydraulics.get(port.hydraulic);
      if (!hyd || boundHydraulics.has(port.hydraulic))
        throw new RangeError('missing or duplicate FMI hydraulic ' + port.hydraulic);
      boundHydraulics.add(port.hydraulic);
      const command = addVar(variables, starts, `${name}.command`, 'input', 'Float64', '1', 0);
      const stroke = addVar(variables, starts, `${name}.stroke`, 'output', 'Float64', 'm');
      const speed = addVar(variables, starts, `${name}.speed`, 'output', 'Float64', 'm/s');
      const force = addVar(variables, starts, `${name}.force`, 'output', 'Float64', 'N');
      const spool = addVar(variables, starts, `${name}.spool`, 'output', 'Float64', '1');
      const pistonPressure = addVar(
        variables,
        starts,
        `${name}.pressure.piston`,
        'output',
        'Float64',
        'Pa'
      );
      const rodPressure = addVar(
        variables,
        starts,
        `${name}.pressure.rod`,
        'output',
        'Float64',
        'Pa'
      );
      const throttlePressure =
        hyd.state.pressures.length > 2
          ? addVar(variables, starts, `${name}.pressure.throttle`, 'output', 'Float64', 'Pa')
          : undefined;
      bindings.push({
        kind: 'hydraulic',
        name,
        id: port.hydraulic,
        command,
        stroke,
        speed,
        force,
        spool,
        pistonPressure,
        rodPressure,
        ...(throttlePressure !== undefined && { throttlePressure }),
      });
      signature.push(['hydraulic', name, port.hydraulic, throttlePressure !== undefined]);
    } else if ('rail' in port) {
      if (!scene.hydraulicRail || boundRail)
        throw new RangeError('missing or duplicate FMI hydraulic rail');
      boundRail = true;
      const command = addVar(variables, starts, `${name}.command`, 'input', 'Float64', '1', 0);
      const pressure = addVar(variables, starts, `${name}.pressure`, 'output', 'Float64', 'Pa');
      const spool = addVar(variables, starts, `${name}.spool`, 'output', 'Float64', '1');
      const usedMachineIds = new Set<string>();
      const machines = (scene.scenario.hydraulicMachines ?? []).map((m) => {
        const suffix = sanitizeSuffix(m.id, usedMachineIds);
        return {
          id: m.id,
          setting: addVar(
            variables,
            starts,
            `${name}.machine.${suffix}.setting`,
            'input',
            'Float64',
            '1',
            m.options.setting ?? 1
          ),
          torque: addVar(
            variables,
            starts,
            `${name}.machine.${suffix}.torque`,
            'output',
            'Float64',
            'N.m'
          ),
          speed: addVar(
            variables,
            starts,
            `${name}.machine.${suffix}.speed`,
            'output',
            'Float64',
            '1/s'
          ),
        };
      });
      bindings.push({ kind: 'rail', name, command, pressure, spool, machines });
      signature.push(['rail', name, machines.map((m) => m.id)]);
    } else if ('soil' in port) {
      const s = scene.soils.get(port.soil);
      if (!s || boundSoils.has(port.soil))
        throw new RangeError('missing or duplicate FMI soil ' + port.soil);
      boundSoils.add(port.soil);
      const time = addVar(variables, starts, `${name}.time`, 'output', 'Float64', 's');
      const activeCells = addVar(variables, starts, `${name}.activeCells`, 'output', 'Int32', null);
      const maxSinkage = addVar(variables, starts, `${name}.maxSinkage`, 'output', 'Float64', 'm');
      const maxRut = addVar(variables, starts, `${name}.maxRut`, 'output', 'Float64', 'm');
      const totalNormalForce = addVar(
        variables,
        starts,
        `${name}.totalNormalForce`,
        'output',
        'Float64',
        'N'
      );
      const loads = s.loads.map((_, i) => ({
        fx: addVar(variables, starts, `${name}.load${i}.force.x`, 'output', 'Float64', 'N'),
        fy: addVar(variables, starts, `${name}.load${i}.force.y`, 'output', 'Float64', 'N'),
        fz: addVar(variables, starts, `${name}.load${i}.force.z`, 'output', 'Float64', 'N'),
        sinkage: addVar(variables, starts, `${name}.load${i}.sinkage`, 'output', 'Float64', 'm'),
        pressure: addVar(variables, starts, `${name}.load${i}.pressure`, 'output', 'Float64', 'Pa'),
      }));
      const probeNames = new Set<string>();
      const probes = (port.probes ?? []).map((p) => {
        if (
          !validName(p.name) ||
          probeNames.has(p.name) ||
          !Number.isFinite(p.x) ||
          !Number.isFinite(p.z)
        )
          throw new RangeError('invalid FMI soil probe ' + p.name);
        probeNames.add(p.name);
        return {
          x: p.x,
          z: p.z,
          height: addVar(
            variables,
            starts,
            `${name}.probe.${p.name}.height`,
            'output',
            'Float64',
            'm'
          ),
          sinkage: addVar(
            variables,
            starts,
            `${name}.probe.${p.name}.sinkage`,
            'output',
            'Float64',
            'm'
          ),
          rut: addVar(variables, starts, `${name}.probe.${p.name}.rut`, 'output', 'Float64', 'm'),
          pressure: addVar(
            variables,
            starts,
            `${name}.probe.${p.name}.pressure`,
            'output',
            'Float64',
            'Pa'
          ),
        };
      });
      bindings.push({
        kind: 'soil',
        name,
        id: port.soil,
        time,
        activeCells,
        maxSinkage,
        maxRut,
        totalNormalForce,
        loads,
        probes,
      });
      signature.push(['soil', name, port.soil, loads.length, probes.map((p) => [p.x, p.z])]);
    } else if ('fluid' in port) {
      if (!scene.fluid || boundFluid) throw new RangeError('missing or duplicate FMI fluid');
      boundFluid = true;
      const time = addVar(variables, starts, `${name}.time`, 'output', 'Float64', 's');
      const boundaries = scene.fluid.boundaries.map((_, i) => ({
        fx: addVar(variables, starts, `${name}.boundary${i}.force.x`, 'output', 'Float64', 'N'),
        fy: addVar(variables, starts, `${name}.boundary${i}.force.y`, 'output', 'Float64', 'N'),
        fz: addVar(variables, starts, `${name}.boundary${i}.force.z`, 'output', 'Float64', 'N'),
        tx: addVar(variables, starts, `${name}.boundary${i}.torque.x`, 'output', 'Float64', 'N.m'),
        ty: addVar(variables, starts, `${name}.boundary${i}.torque.y`, 'output', 'Float64', 'N.m'),
        tz: addVar(variables, starts, `${name}.boundary${i}.torque.z`, 'output', 'Float64', 'N.m'),
      }));
      bindings.push({ kind: 'fluid', name, time, boundaries });
      signature.push(['fluid', name, boundaries.length]);
    } else {
      const sb = scene.softBodies.get(port.softBody);
      if (!sb || boundSoftBodies.has(port.softBody))
        throw new RangeError('missing or duplicate FMI soft body ' + port.softBody);
      boundSoftBodies.add(port.softBody);
      bindings.push({
        kind: 'softBody',
        name,
        id: port.softBody,
        comX: addVar(variables, starts, `${name}.com.x`, 'output', 'Float64', 'm'),
        comY: addVar(variables, starts, `${name}.com.y`, 'output', 'Float64', 'm'),
        comZ: addVar(variables, starts, `${name}.com.z`, 'output', 'Float64', 'm'),
        velX: addVar(variables, starts, `${name}.vel.x`, 'output', 'Float64', 'm/s'),
        velY: addVar(variables, starts, `${name}.vel.y`, 'output', 'Float64', 'm/s'),
        velZ: addVar(variables, starts, `${name}.vel.z`, 'output', 'Float64', 'm/s'),
        kineticEnergy: addVar(variables, starts, `${name}.kineticEnergy`, 'output', 'Float64', 'J'),
      });
      signature.push(['softBody', name, port.softBody]);
    }
  }

  return { bindings, starts, wheeledSoils, signature };
}

/** Sample state-derived subsystem outputs (plus optional step-telemetry reports) into `out`. */
export function sampleSubsystems(
  scene: LoadedScenario,
  plan: SubsystemPlan,
  out: Float64Array,
  reports?: SubsystemStepReports
): void {
  for (const b of plan.bindings) {
    if (b.kind === 'wheeled') {
      const ctrl = scene.controllers.get(b.id)!;
      if (ctrl.type !== 'wheeled') continue;
      const rep = reports?.wheeled.get(b.id);
      if (rep) {
        out[b.rpm] = rep.rpm;
        out[b.engineTorque] = rep.engineTorque;
        out[b.ratio] = rep.ratio;
      }
      for (let i = 0; i < b.wheels.length; i++) {
        const wb = b.wheels[i]!;
        const w = rep?.wheels[i];
        if (w) {
          out[wb.steering] = w.steering;
          out[wb.speed] = w.speed;
          out[wb.driveTorque] = w.driveTorque;
          out[wb.normalLoad] = w.contact?.normalLoad ?? 0;
          out[wb.compression] = w.contact?.compression ?? 0;
          if (wb.angularSpeed !== undefined) out[wb.angularSpeed] = w.angularSpeed ?? 0;
          if (wb.angle !== undefined) out[wb.angle] = w.angle ?? 0;
          if (wb.brakeTorque !== undefined) out[wb.brakeTorque] = w.brakeTorque ?? 0;
        } else if (ctrl.vehicle.state) {
          if (wb.angularSpeed !== undefined)
            out[wb.angularSpeed] = ctrl.vehicle.state.wheelSpeeds[i] ?? 0;
          if (wb.angle !== undefined) out[wb.angle] = ctrl.vehicle.state.wheelAngles[i] ?? 0;
        }
      }
    } else if (b.kind === 'tracked') {
      const ctrl = scene.controllers.get(b.id)!;
      if (ctrl.type !== 'tracked') continue;
      const rep = reports?.tracked.get(b.id);
      for (const sb of b.sides) {
        const trackState = ctrl.vehicle[sb.side];
        const sideRep = rep?.[sb.side];
        out[sb.distance] = sideRep?.distance ?? trackState.distance;
        out[sb.angularVelocity] = sideRep?.angularVelocity ?? trackState.angularVelocity;
        if (sideRep) {
          out[sb.speed] = sideRep.speed;
          out[sb.driveTorque] = sideRep.driveTorque;
          out[sb.brakeTorque] = sideRep.brakeTorque;
          out[sb.traction] = sideRep.traction;
          out[sb.normalLoad] = sideRep.normalLoad;
        }
      }
      if (rep?.powertrain) {
        if (b.rpm !== undefined) out[b.rpm] = rep.powertrain.rpm;
        if (b.engineTorque !== undefined) out[b.engineTorque] = rep.powertrain.engineTorque;
        if (b.ratio !== undefined) out[b.ratio] = rep.powertrain.ratio;
      }
    } else if (b.kind === 'rayVehicle') {
      const ctrl = scene.controllers.get(b.id)!;
      if (ctrl.type !== 'rayVehicle') continue;
      const contacts = reports?.ray.get(b.id);
      for (let i = 0; i < b.wheels.length; i++) {
        const wb = b.wheels[i]!;
        const contact = contacts?.[i];
        out[wb.rotation] = contact?.rotation ?? ctrl.vehicle.wheels[i]!.rotation;
        if (contact) {
          out[wb.suspensionLength] = contact.length;
          out[wb.suspensionForce] = contact.suspensionForce;
          out[wb.grounded] = contact.hit ? 1 : 0;
        }
      }
    } else if (b.kind === 'hydraulic') {
      const hyd = scene.hydraulics.get(b.id)!;
      const motion = getHydraulicMotion(scene.world, hyd.attachment);
      const rep = reports?.hydraulics.get(b.id);
      out[b.stroke] = motion.stroke;
      out[b.speed] = motion.speed;
      if (rep) out[b.force] = rep.force;
      out[b.spool] = hyd.state.spool;
      out[b.pistonPressure] = hyd.state.pressures[0]!;
      out[b.rodPressure] = hyd.state.pressures[1]!;
      if (b.throttlePressure !== undefined) out[b.throttlePressure] = hyd.state.pressures[2] ?? 0;
    } else if (b.kind === 'rail') {
      const rail = scene.hydraulicRail!;
      out[b.pressure] = reports?.rail?.pressure ?? rail.state.pressure;
      out[b.spool] = reports?.rail?.spool ?? rail.state.spool;
      for (const m of b.machines) {
        const rep = reports?.machines.get(m.id);
        if (rep) {
          out[m.torque] = rep.torque;
          out[m.speed] = rep.terminalSpeed;
        }
      }
    } else if (b.kind === 'soil') {
      const s = scene.soils.get(b.id)!.soil;
      out[b.time] = s.time;
      out[b.activeCells] = s.active.size;
      let maxSink = 0;
      let maxRut = 0;
      for (let k = 0; k < s.sinkage.length; k++) {
        if (s.sinkage[k]! > maxSink) maxSink = s.sinkage[k]!;
        if (s.rut[k]! > maxRut) maxRut = s.rut[k]!;
      }
      out[b.maxSinkage] = maxSink;
      out[b.maxRut] = maxRut;
      const contacts = reports?.soils.get(b.id);
      if (contacts) {
        let total = 0;
        for (let i = 0; i < b.loads.length; i++) {
          const lb = b.loads[i]!;
          const c = contacts[i];
          if (!c) continue;
          total += c.normalForce;
          out[lb.fx] = c.force[0]!;
          out[lb.fy] = c.force[1]!;
          out[lb.fz] = c.force[2]!;
          out[lb.sinkage] = c.sinkage;
          out[lb.pressure] = c.pressure;
        }
        out[b.totalNormalForce] = total;
      }
      for (const p of b.probes) {
        const sample = soilSample(s, p.x, p.z);
        if (sample) {
          out[p.height] = sample.height;
          out[p.sinkage] = sample.sinkage;
          out[p.rut] = sample.rut;
          out[p.pressure] = sample.pressure;
        }
      }
    } else if (b.kind === 'fluid') {
      out[b.time] = scene.fluid!.fluid.time;
      const rep = reports?.fluid;
      if (rep) {
        for (let i = 0; i < b.boundaries.length; i++) {
          const bb = b.boundaries[i]!;
          const load = rep.loads[i];
          if (!load) continue;
          out[bb.fx] = load.force[0]!;
          out[bb.fy] = load.force[1]!;
          out[bb.fz] = load.force[2]!;
          out[bb.tx] = load.torque[0]!;
          out[bb.ty] = load.torque[1]!;
          out[bb.tz] = load.torque[2]!;
        }
      }
    } else {
      const sb = scene.softBodies.get(b.id)!;
      let totalMass = 0;
      let px = 0,
        py = 0,
        pz = 0;
      let vx = 0,
        vy = 0,
        vz = 0;
      let ke = 0;
      for (let i = 0; i < sb.particles.length; i++) {
        const m = sb.masses[i]!;
        if (m <= 0) continue;
        const p = getPosition(scene.world, sb.particles[i]!);
        const v = getLinearVelocity(scene.world, sb.particles[i]!);
        totalMass += m;
        px += m * p[0]!;
        py += m * p[1]!;
        pz += m * (p[2] ?? 0);
        vx += m * v[0]!;
        vy += m * v[1]!;
        vz += m * (v[2] ?? 0);
        ke += 0.5 * m * (v[0]! * v[0]! + v[1]! * v[1]! + (v[2] ?? 0) * (v[2] ?? 0));
      }
      if (totalMass > 0) {
        out[b.comX] = px / totalMass;
        out[b.comY] = py / totalMass;
        out[b.comZ] = pz / totalMass;
        out[b.velX] = vx / totalMass;
        out[b.velY] = vy / totalMass;
        out[b.velZ] = vz / totalMass;
      }
      out[b.kineticEnergy] = ke;
    }
  }
}

/** Step all scenario subsystems onto `trial` and advance `trial.world` once. */
export function stepExportSubsystems(
  trial: LoadedScenario,
  dt: number,
  inputs: Float64Array,
  plan: SubsystemPlan,
  advance: typeof step,
  reducedEfforts: Map<string, Float64Array>
): SubsystemStepReports {
  const reports: SubsystemStepReports = {
    wheeled: new Map(),
    tracked: new Map(),
    ray: new Map(),
    hydraulics: new Map(),
    machines: new Map(),
    soils: new Map(),
  };

  const wheeledById = new Map<string, WheeledBinding>();
  const trackedById = new Map<string, TrackedBinding>();
  const rayById = new Map<string, RayVehicleBinding>();
  const hydById = new Map<string, HydraulicBinding>();
  let railBinding: RailBinding | undefined;
  for (const b of plan.bindings) {
    if (b.kind === 'wheeled') wheeledById.set(b.id, b);
    else if (b.kind === 'tracked') trackedById.set(b.id, b);
    else if (b.kind === 'rayVehicle') rayById.set(b.id, b);
    else if (b.kind === 'hydraulic') hydById.set(b.id, b);
    else if (b.kind === 'rail') railBinding = b;
  }

  for (const tire of trial.shellTires.values()) applyShellTire(trial.world, tire, dt);

  for (const [id, ctrl] of trial.controllers) {
    if (ctrl.type === 'wheeled') {
      const b = wheeledById.get(id);
      const soilId = plan.wheeledSoils.get(id);
      const soil = soilId ? trial.soils.get(soilId)?.soil : undefined;
      const input: VehicleInput = b
        ? {
            throttle: inputs[b.throttle]!,
            brake: inputs[b.brake]!,
            steering: inputs[b.steering]!,
            gear: inputs[b.autoGear]! !== 0 ? 'auto' : Math.trunc(inputs[b.gear]!),
            ...(b.clutch !== undefined && { clutch: inputs[b.clutch]! }),
            ...(b.ignition !== undefined && { ignition: inputs[b.ignition]! !== 0 }),
            ...(b.starter !== undefined && { starter: inputs[b.starter]! !== 0 }),
            ...(b.diffLocks && {
              differentialLocks: {
                ...(b.diffLocks.front !== undefined && { front: inputs[b.diffLocks.front]! }),
                ...(b.diffLocks.rear !== undefined && { rear: inputs[b.diffLocks.rear]! }),
                ...(b.diffLocks.center !== undefined && { center: inputs[b.diffLocks.center]! }),
              },
            }),
          }
        : {
            throttle: 0,
            brake: 0,
            steering: 0,
            gear: ctrl.vehicle.powertrain || ctrl.vehicle.shaftDrive ? 'auto' : 1,
          };
      reports.wheeled.set(id, applyVehicle(trial.world, ctrl.vehicle, input, dt, soil));
    } else if (ctrl.type === 'tracked') {
      const b = trackedById.get(id);
      const input: TrackedVehicleInput = b
        ? {
            throttle: inputs[b.throttle]!,
            steering: inputs[b.steering]!,
            brake: inputs[b.brake]!,
            leftBrake: inputs[b.leftBrake]!,
            rightBrake: inputs[b.rightBrake]!,
            ...(b.gyration !== undefined && { gyration: inputs[b.gyration]! !== 0 }),
            ...(b.gear !== undefined &&
              b.autoGear !== undefined && {
                gear: inputs[b.autoGear]! !== 0 ? 'auto' : Math.trunc(inputs[b.gear]!),
              }),
          }
        : { throttle: 0, steering: 0 };
      reports.tracked.set(id, applyTrackedVehicle(trial.world, ctrl.vehicle, input, dt, ctrl.soil));
    } else {
      const b = rayById.get(id);
      if (b) {
        for (let i = 0; i < b.wheels.length; i++) {
          const wb = b.wheels[i]!;
          setRayVehicleWheel(ctrl.vehicle, i, {
            steering: inputs[wb.steering]!,
            engineForce: inputs[wb.engineForce]!,
            brake: inputs[wb.brake]!,
          });
        }
      }
      reports.ray.set(id, updateRayVehicle(trial.world, ctrl.vehicle, dt));
    }
  }

  for (const [id, binding] of trial.soils) {
    if (!binding.loads.length) continue;
    reports.soils.set(id, applySoil(trial.world, binding.soil, binding.loads, dt));
  }

  if (trial.hydraulics.size || trial.hydraulicRail) {
    const commands: Record<string, number> = {};
    for (const id of trial.hydraulics.keys()) {
      const b = hydById.get(id);
      commands[id] = b ? inputs[b.command]! : 0;
    }
    const machineSettings: Record<string, number> | undefined =
      railBinding && railBinding.machines.length
        ? Object.fromEntries(railBinding.machines.map((m) => [m.id, inputs[m.setting]!]))
        : undefined;
    const hydReport = stepScenarioHydraulics(trial, commands, dt, {
      advance,
      ...(trial.hydraulicRail && {
        railCommand: railBinding ? inputs[railBinding.command]! : 0,
      }),
      ...(machineSettings && { machineSettings }),
    });
    for (const [id, res] of hydReport.results) reports.hydraulics.set(id, res);
    if (hydReport.rail)
      (reports as { rail?: { pressure: number; spool: number } }).rail = {
        pressure: hydReport.rail.next.pressure,
        spool: hydReport.rail.next.spool,
      };
    if (hydReport.machines)
      for (const [id, res] of hydReport.machines) reports.machines.set(id, res);
  } else if (trial.fluid) {
    (reports as { fluid?: FluidCouplingReport }).fluid = stepCoupledFluid(trial.fluid, dt, advance);
  } else if (trial.softBodies.size) {
    stepScenarioSoftBodies(trial, dt, { splitSkins: false, splitClusters: false });
  } else if (trial.reduced) {
    stepScenarioReduced(trial, dt, {
      efforts: Object.fromEntries(reducedEfforts),
      rigidStepper: advance,
      coupleRigidBodies: true,
    });
  } else {
    advance(trial.world, dt);
  }

  return reports;
}
