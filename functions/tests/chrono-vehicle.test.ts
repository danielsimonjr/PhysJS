import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'bun:test';
import {
  addBody,
  addCollider,
  applyVehicle,
  createVehicle,
  createWorld,
  getPosition,
  importChronoVehicleJson,
  loadFialaTireJson,
  step,
} from '../src/index';

const hmmwvFialaJson = `// Chrono 10 HMMWV Fiala tire sample
{
  "Name": "HMMWV Fiala Tire",
  "Type": "Tire",
  "Template": "FialaTire",
  "Mass": 37.6,
  "Inertia": [3.84, 6.69, 3.84],
  "Coefficient of Friction": 0.85,
  "Fiala Parameters": {
    "Unloaded Radius": 0.467,
    "Width": 0.317,
    "Vertical Stiffness": 310000,
    "Vertical Damping": 500,
    "Rolling Resistance": 0.015,
    "CSLIP": 150000,
    "CALPHA": 110000,
    "UMIN": 0.7,
    "UMAX": 0.9
  },
  "Visualization": { "Mesh": "hmmwv/tire.obj" }
}`;

const hmmwvChassis = {
  Name: 'HMMWV Rigid Chassis',
  Type: 'Chassis',
  Template: 'RigidChassis',
  Components: [
    {
      Mass: 2086.5,
      COM: [0.056, 0, 0.213],
      'Moments of Inertia': [1078.52, 2955.66, 3570.2],
    },
  ],
  Visualization: { Mesh: 'hmmwv/chassis.obj' },
};

const hmmwvDoubleWishbone = {
  Name: 'HMMWV DoubleWishbone',
  Type: 'Suspension',
  Template: 'DoubleWishbone',
  Spindle: { Location: [0, 0.91, -0.026], Mass: 14.7, Inertia: [0.04, 0.02, 0.04] },
  Upright: { Mass: 19.45, Inertia: [0.16, 0.12, 0.16] },
  'Upper Control Arm': {
    Mass: 5.8,
    Inertia: [0.05, 0.05, 0.05],
    'Location Chassis Front': [0.22, 0.46, 0.25],
    'Location Chassis Back': [-0.22, 0.46, 0.25],
    'Location Upright': [0, 0.74, 0.22],
  },
  'Lower Control Arm': {
    Mass: 23.9,
    Inertia: [0.2, 0.2, 0.2],
    'Location Chassis Front': [0.25, 0.35, -0.18],
    'Location Chassis Back': [-0.25, 0.35, -0.18],
    'Location Upright': [0, 0.78, -0.18],
  },
  Tierod: { 'Location Upright': [-0.14, 0.8, -0.08] },
  Spring: {
    'Location Chassis': [0, 0.56, 0.24],
    'Location Arm': [0, 0.65, -0.16],
    'Free Length': 0.52,
    'Spring Coefficient': 167000,
  },
  Shock: {
    'Location Chassis': [0, 0.56, 0.24],
    'Location Arm': [0, 0.65, -0.16],
    'Damping Coefficient': 14000,
  },
  'Camber Angle (deg)': -0.5,
};

const hmmwvPitman = {
  Name: 'HMMWV PitmanArm',
  Type: 'Steering',
  Template: 'PitmanArm',
  'Maximum Angle (deg)': 30,
  'Pitman Arm': {
    Mass: 2.6,
    Inertia: [0.02, 0.02, 0.02],
    'Location Revolute': [0.18, 0.22, 0],
    'Location Universal': [0.0, 0.22, 0],
  },
  'Steering Link': { Mass: 4.5, Inertia: [0.05, 0.05, 0.05], Length: 0.9 },
};

const hmmwvAntiRoll = {
  Name: 'HMMWV AntiRoll',
  Type: 'Antirollbar',
  Template: 'AntirollBarRSD',
  'Arm Mass': 4.5,
  'Arm Inertia': [0.05, 0.05, 0.05],
  'Arm Length': 0.25,
  'Droplink Height': 0.15,
  'Spring Coefficient': 12000,
  'Damping Coefficient': 100,
};

const hmmwvVehicle = {
  Name: 'HMMWV',
  Type: 'Vehicle',
  Template: 'WheeledVehicle',
  Chassis: { 'Input File': 'hmmwv/Chassis.json' },
  Axles: [
    {
      'Suspension Input File': 'hmmwv/FrontSusp.json',
      'Suspension Location': [1.689, 0, 0],
      'Antirollbar Input File': 'hmmwv/AntiRoll.json',
    },
    {
      'Suspension Input File': 'hmmwv/RearSusp.json',
      'Suspension Location': [-1.689, 0, 0],
    },
  ],
  'Steering Subsystems': [{ 'Input File': 'hmmwv/Pitman.json', Location: [1.55, 0, -0.08] }],
  Driveline: { 'Input File': 'hmmwv/Driveline4WD.json' },
};

const minimalVehicle = {
  Name: 'Base2Axle',
  Type: 'Vehicle',
  Template: 'WheeledVehicle',
  Axles: [{ 'Suspension Location': [1.689, 0, 0] }, { 'Suspension Location': [-1.689, 0, 0] }],
};

describe('importChronoVehicleJson', () => {
  it('imports a bundled Chrono 10 HMMWV 4WD template and steps a live createVehicle world', () => {
    const imported = importChronoVehicleJson({
      vehicle: hmmwvVehicle,
      chassis: hmmwvChassis,
      suspensions: hmmwvDoubleWishbone,
      steering: hmmwvPitman,
      antiRoll: { front: hmmwvAntiRoll },
      tires: hmmwvFialaJson,
      wheels: { Type: 'Wheel', Template: 'Wheel', Mass: 18, Inertia: [0.5, 1.1, 0.5] },
      brakes: {
        front: { Type: 'Brake', Template: 'BrakeSimple', 'Maximum Torque': 4000 },
        rear: { Type: 'Brake', Template: 'BrakeSimple', 'Maximum Torque': 3000 },
      },
      driveline: {
        Type: 'Driveline',
        Template: 'ShaftsDriveline4WD',
        'Conical Gear Ratio': 0.39,
        'Differential Box Inertia': 0.6,
        'Front Shaft Inertia': 0.4,
        'Rear Shaft Inertia': 0.4,
        'Front Torque Fraction': 0.5,
        'Axle Differential Locking Limit': 150,
        'Central Differential Locking Limit': 300,
      },
      engine: {
        Type: 'Engine',
        Template: 'EngineShafts',
        'Motor Block Inertia': 0.45,
        'Map Full Throttle': [
          [100, 300],
          [250, 440],
          [400, 320],
        ],
        'Map Zero Throttle': [
          [100, -25],
          [400, -80],
        ],
      },
      transmission: {
        Type: 'Transmission',
        Template: 'AutomaticTransmissionShafts',
        'Forward Gear Ratios': [0.27, 0.48, 0.72, 1.0],
        'Reverse Gear Ratio': -0.25,
        'Shift Points': [
          [120, 280],
          [140, 300],
          [160, 320],
          [180, 360],
        ],
        'Input Shaft Inertia': 0.25,
        'Output Shaft Inertia': 0.25,
      },
    });

    expect(imported.name).toBe('HMMWV');
    // ISO [Ixx, Iyy, Izz] -> PhysJS [Iyy, Izz, Ixx]
    expect(imported.chassis.inertia).toEqual([2955.66, 3570.2, 1078.52]);
    expect(imported.comOffset).toEqual([0, 0.213, 0.056]);
    expect(imported.options.wheelbase).toBeCloseTo(3.378, 6);
    expect(imported.options.track).toBeCloseTo(1.82, 6);
    expect(imported.options.gears[0]!).toBeCloseTo(1 / 0.27, 6);
    expect(imported.options.reverseRatio).toBeCloseTo(4, 6);
    expect(imported.options.frontBrake).toBeCloseTo(4000 / 7000, 6);
    expect(imported.options.suspension?.steering?.pitman?.lever).toBeCloseTo(0.18, 6);
    expect(imported.options.suspension?.antiRoll?.front?.stiffness).toBe(12000);
    expect(imported.options.shaftDrive?.driveline?.front?.ratio).toBeCloseTo(0.39, 6);
    expect(imported.options.shaftDrive?.driveline?.centerLockingTorque).toBe(300);
    expect(imported.options.tireIntegration).toBe('explicit');
    expect(imported.ignored).toContain('chassis.Visualization');
    expect(imported.ignored).toContain('tire.Visualization');

    // Step live vehicle on flat ground under throttle & slight steer without NaN.
    const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
    const ground = addBody(world, { type: 'static', position: [0, 0, 0] });
    addCollider(world, ground, {
      shape: { type: 'halfSpace', normal: [0, 1, 0] },
      density: 1,
      friction: 0.9,
    });
    const body = addBody(world, { ...imported.chassis, position: [0, 0.55, 0] });
    const vehicle = createVehicle(world, body, imported.options);
    for (let i = 0; i < 60; i++) {
      applyVehicle(world, vehicle, { throttle: 0.5, steering: 0.08, brake: 0, gear: 1 }, 1 / 120);
      step(world, 1 / 120);
    }
    const pos = getPosition(world, body);
    expect(pos.every(Number.isFinite)).toBe(true);
    expect(pos[2]!).toBeGreaterThan(0.05);
  });

  it('resolves a Sedan FWD file-map with MacPhersonStrut, SemiTrailingArm, RackPinion and TMsimpleTire', () => {
    const files: Record<string, string> = {
      'sedan/Chassis.json': JSON.stringify({
        Type: 'Chassis',
        Template: 'RigidChassis',
        Mass: 1450,
        COM: [0, 0, 0.1],
        'Moments of Inertia': [450, 2100, 2400],
      }),
      'sedan/Front.json': JSON.stringify({
        Type: 'Suspension',
        Template: 'MacPhersonStrut',
        Spindle: { Location: [0, 0.78, 0], Mass: 6, Inertia: [0.04, 0.04, 0.04] },
        Upright: { Mass: 9, Inertia: [0.08, 0.08, 0.08] },
        'Lower Control Arm': {
          Mass: 4.5,
          Inertia: [0.04, 0.04, 0.04],
          'Location Chassis Front': [0.15, 0.32, -0.1],
          'Location Chassis Back': [-0.15, 0.32, -0.1],
          'Location Upright': [0, 0.7, -0.1],
        },
        Strut: {
          Mass: 3.5,
          Inertia: [0.03, 0.03, 0.03],
          'Location Chassis': [-0.02, 0.62, 0.44],
          'Location Upright': [0, 0.72, 0.06],
        },
        Tierod: { 'Location Upright': [-0.12, 0.7, -0.05] },
        Spring: { 'Free Length': 0.42, 'Spring Coefficient': 32000 },
        Shock: { 'Damping Coefficient': 3200 },
      }),
      'sedan/Rear.json': JSON.stringify({
        Type: 'Suspension',
        Template: 'SemiTrailingArm',
        Spindle: { Location: [0, 0.78, 0], Mass: 5, Inertia: [0.04, 0.04, 0.04] },
        Upright: { Mass: 8, Inertia: [0.07, 0.07, 0.07] },
        'Trailing Arm': {
          Mass: 7,
          Inertia: [0.07, 0.07, 0.07],
          'Location Chassis Inner': [0.35, 0.28, -0.02],
          'Location Chassis Outer': [0.25, 0.58, -0.02],
          COM: [0.15, 0.52, -0.01],
        },
        Spring: {
          'Location Chassis': [0.04, 0.66, 0.38],
          'Location Arm': [0.04, 0.66, -0.02],
          'Free Length': 0.44,
          'Spring Coefficient': 28000,
        },
        Shock: { 'Damping Coefficient': 2800 },
      }),
      'sedan/Rack.json': JSON.stringify({
        Type: 'Steering',
        Template: 'RackPinion',
        Rack: { Length: 0.86, Mass: 5, Inertia: [0.04, 0.04, 0.04] },
        Pinion: { Radius: 0.025, 'Maximum Angle': 2.0 },
      }),
      'sedan/Driveline.json': JSON.stringify({
        Type: 'Driveline',
        Template: 'SimpleDriveline',
        'Front Torque Fraction': 1,
        'Conical Gear Ratio': 0.26,
      }),
      'sedan/Tire.json': JSON.stringify({
        Type: 'Tire',
        Template: 'TMsimpleTire',
        Mass: 10,
        Inertia: [0.7, 1.2, 0.7],
        Estimate: {
          Class: 'passenger',
          Width: 0.225,
          'Aspect Ratio': 45,
          'Rim Diameter': 17,
          'Load Index': 94,
        },
      }),
    };

    const imported = importChronoVehicleJson({
      vehicle: `/* Sedan FWD */ {
        "Name": "Sedan",
        "Type": "Vehicle",
        "Template": "WheeledVehicle",
        "Chassis": { "Input File": "sedan/Chassis.json" },
        "Axles": [
          { "Suspension Input File": "sedan/Front.json", "Suspension Location": [1.35, 0, 0], "Tire Input File": "sedan/Tire.json" },
          { "Suspension Input File": "sedan/Rear.json", "Suspension Location": [-1.35, 0, 0], "Tire Input File": "sedan/Tire.json" }
        ],
        "Steering Subsystems": [{ "Input File": "sedan/Rack.json", "Location": [1.23, 0, -0.05] }],
        "Driveline": { "Input File": "sedan/Driveline.json" }
      }`,
      files,
      engine: {
        Type: 'Engine',
        Template: 'EngineSimpleMap',
        'Map Full Throttle': [
          [100, 160],
          [350, 240],
          [600, 180],
        ],
        'Map Zero Throttle': [
          [100, -15],
          [600, -55],
        ],
      },
      transmission: {
        Type: 'Transmission',
        Template: 'AutomaticTransmissionSimpleMap',
        'Forward Gear Ratios': [0.28, 0.45, 0.68, 1.0],
        'Reverse Gear Ratio': -0.25,
        'Shift Points': [
          [150, 420],
          [170, 440],
          [190, 460],
          [210, 480],
        ],
      },
    });

    expect(imported.options.frontDrive).toBe(1);
    expect(imported.options.suspension?.frontMacPherson).toBeDefined();
    expect(imported.options.suspension?.rearTrailingArm).toBeDefined();
    expect(imported.options.suspension?.steering?.pitman).toBeUndefined();
    expect(imported.options.automatic?.shiftBands).toHaveLength(4);
    expect(imported.options.tire?.model).toBe('tmsimple');

    const world = createWorld({ dims: 3, gravity: [0, -9.81, 0] });
    const ground = addBody(world, { type: 'static' });
    addCollider(world, ground, { shape: { type: 'halfSpace', normal: [0, 1, 0] }, density: 1 });
    const body = addBody(world, { ...imported.chassis, position: [0, 0.75, 0] });
    const vehicle = createVehicle(world, body, imported.options);
    for (let i = 0; i < 30; i++) {
      applyVehicle(world, vehicle, { throttle: 0.4, steering: 0.05, brake: 0, gear: 1 }, 1 / 120);
      step(world, 1 / 120);
    }
    expect(getPosition(world, body).every(Number.isFinite)).toBe(true);
  });

  it('imports LeafspringAxle and SolidThreeLinkAxle RWD pickups with TMeasyTire and ShaftsDriveline2WD', () => {
    const tmeasy = {
      Type: 'Tire',
      Template: 'TMeasyTire',
      Mass: 20,
      Inertia: [1.5, 2.6, 1.5],
      'TMeasy Parameters': {
        'Unloaded Radius': 0.42,
        Width: 0.26,
        'Nominal Load': 6000,
        'Max Load': 18000,
        'Vertical Stiffness': 260000,
        'Vertical Damping': 400,
        'Rolling Resistance': 0.012,
      },
    };
    const driveline2wd = {
      Type: 'Driveline',
      Template: 'ShaftsDriveline2WD',
      'Driven Axle': 'rear',
      'Conical Gear Ratio': 0.28,
      'Differential Box Inertia': 0.5,
      'Axle Differential Locking Limit': 250,
    };
    const leaf = {
      Type: 'Suspension',
      Template: 'LeafspringAxle',
      Spindle: { Location: [0, 0.91, 0], Mass: 8, Inertia: [0.05, 0.05, 0.05] },
      'Axle Tube': { Mass: 70, Inertia: [14, 2, 14] },
      Spring: { 'Location Arm': [0, 0.65, 0], 'Free Length': 0.48, 'Spring Coefficient': 90000 },
      Shock: { 'Damping Coefficient': 7000 },
    };
    const threeLink = {
      Type: 'Suspension',
      Template: 'SolidThreeLinkAxle',
      Spindle: { Location: [0, 0.91, 0], Mass: 8, Inertia: [0.05, 0.05, 0.05] },
      'Axle Tube': { Mass: 70, Inertia: [14, 2, 14] },
      'Triangular Link': {
        Mass: 9,
        Inertia: [0.09, 0.09, 0.09],
        'Location Chassis': [0.5, 0, 0.14],
        'Location Axle': [0, 0, 0.16],
      },
      'Lower Link': {
        Mass: 6,
        Inertia: [0.06, 0.06, 0.06],
        'Location Chassis': [0.55, 0.55, -0.08],
        'Location Axle': [0, 0.55, -0.08],
      },
      Spring: { 'Location Arm': [0, 0.65, 0], 'Free Length': 0.48, 'Spring Coefficient': 90000 },
      Shock: { 'Damping Coefficient': 7000 },
    };

    const withLeaf = importChronoVehicleJson({
      vehicle: minimalVehicle,
      chassis: hmmwvChassis,
      suspensions: { front: hmmwvDoubleWishbone, rear: leaf },
      tires: tmeasy,
      driveline: driveline2wd,
    });
    expect(withLeaf.options.frontDrive).toBe(0);
    expect(withLeaf.options.suspension?.rearLeafAxle?.springTrack).toBeCloseTo(1.3, 6);
    expect(withLeaf.options.shaftDrive?.driveline?.rear?.lockingTorque).toBe(250);
    expect(withLeaf.options.tire?.model).toBe('tmeasy');

    const withThree = importChronoVehicleJson({
      vehicle: minimalVehicle,
      chassis: hmmwvChassis,
      suspensions: { front: hmmwvDoubleWishbone, rear: threeLink },
      tires: tmeasy,
      driveline: driveline2wd,
    });
    expect(withThree.options.suspension?.rearThreeLinkAxle?.linkTrack).toBeCloseTo(1.1, 6);
  });

  it('dispatches Pac02Tire (.tir via resolveFile), Pac89Tire and FialaTire identically to dedicated loaders', () => {
    const tirFixture = readFileSync(
      new URL('../../examples/vehicle-pac02.tir', import.meta.url),
      'utf8'
    );
    const pac02 = importChronoVehicleJson(
      {
        vehicle: minimalVehicle,
        chassis: hmmwvChassis,
        suspensions: hmmwvDoubleWishbone,
        tires: {
          Type: 'Tire',
          Template: 'Pac02Tire',
          'Property File': 'tires/vehicle-pac02.tir',
          Mass: 20,
          Inertia: [1.5, 2.5, 1.5],
        },
        resolveFile: (path) => {
          if (path === 'tires/vehicle-pac02.tir') return tirFixture;
          throw new Error('unexpected path: ' + path);
        },
      },
      { physicalSuspension: false, pac02: { interpretation: 'chrono10' } }
    );
    expect(pac02.options.tire?.model).toBe('pac02');
    expect(pac02.options.radius).toBe(0.32);
    expect(pac02.options.tireIntegration).toBe('explicit');

    const pac89 = importChronoVehicleJson(
      {
        vehicle: minimalVehicle,
        chassis: hmmwvChassis,
        suspensions: hmmwvDoubleWishbone,
        tires: {
          Type: 'Tire',
          Template: 'Pac89Tire',
          Mass: 20,
          Inertia: [1, 2, 1],
          'Pac89 Parameters': {
            'Unloaded Radius': 0.35,
            Width: 0.22,
            'Vertical Stiffness': 220000,
            'Lateral Stiffness': 140000,
            Longitudinal: [1.65, 0, 1688, 0, 229, 0, 0, 0, -10, 0, 0],
            Lateral: [1.3, 0, 1688, 1788, 6.026, 0, -0.359, 1, 0, 0, 0, 0, 0, 0],
            Aligning: [
              2.4, -2.72, -2.28, -1.86, -2.73, 0.11, -0.07, 0.643, -4.04, 0.015, -0.066, 0.945,
              0.03, 0.07, 0.02, -0.1, 0.05, 0,
            ],
          },
        },
      },
      { physicalSuspension: false }
    );
    expect(pac89.options.tire?.model).toBe('pac89');

    const directFiala = loadFialaTireJson(hmmwvFialaJson);
    const viaImporter = importChronoVehicleJson(
      {
        vehicle: minimalVehicle,
        chassis: hmmwvChassis,
        suspensions: hmmwvDoubleWishbone,
        tires: hmmwvFialaJson,
      },
      { physicalSuspension: false }
    );
    expect(viaImporter.options.tire).toEqual(directFiala.tire);
    expect(viaImporter.options.radius).toBe(directFiala.radius);
  });

  it('emits ray fallback options, asymmetric-track warnings and rejects invalid Chrono templates', () => {
    const narrowRear = {
      ...hmmwvDoubleWishbone,
      Spindle: { Location: [0, 0.85, -0.026], Mass: 14, Inertia: [0.04, 0.02, 0.04] },
    };
    const res = importChronoVehicleJson(
      {
        vehicle: minimalVehicle,
        chassis: hmmwvChassis,
        suspensions: [hmmwvDoubleWishbone, narrowRear],
      },
      { physicalSuspension: false }
    );
    expect(res.options.suspension).toBeUndefined();
    expect(res.warnings.length).toBeGreaterThan(0);

    // Rejects wrong template, 3-axle vehicle, missing input file, unterminated comment, and MacPherson without steering.
    expect(() =>
      importChronoVehicleJson({
        vehicle: { Type: 'Vehicle', Template: 'TrackedVehicle', Axles: [] },
      })
    ).toThrow(RangeError);
    expect(() =>
      importChronoVehicleJson({
        vehicle: { Type: 'Vehicle', Template: 'WheeledVehicle', Axles: [{}, {}, {}] },
      })
    ).toThrow(RangeError);
    expect(() => importChronoVehicleJson({ vehicle: hmmwvVehicle })).toThrow(
      /missing Chrono input file/
    );
    expect(() => importChronoVehicleJson({ vehicle: '/* unterminated' })).toThrow(SyntaxError);
    expect(() =>
      importChronoVehicleJson({
        vehicle: {
          Type: 'Vehicle',
          Template: 'WheeledVehicle',
          Axles: [{ 'Suspension Location': [1.3, 0, 0] }, { 'Suspension Location': [-1.3, 0, 0] }],
        },
        chassis: hmmwvChassis,
        suspensions: {
          Type: 'Suspension',
          Template: 'MacPhersonStrut',
          Spindle: { Location: [0, 0.78, 0] },
        },
        tires: hmmwvFialaJson,
      })
    ).toThrow(/steering/);
  });
});
