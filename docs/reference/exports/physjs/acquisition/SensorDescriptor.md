[PhysJS Reference](../../index.md) / [Acquisition](index.md) / SensorDescriptor

# SensorDescriptor

<!-- BEGIN GENERATED (api-docs-gen) -->

**Package:** [`@danielsimonjr/physjs`](https://www.npmjs.com/package/@danielsimonjr/physjs)

**Kind:** type · **Entry:** `.` · **Source:** [`functions/src/acquisition.ts:55`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/acquisition.ts#L55)

**Usage**

```ts
type SensorDescriptor
```

Configuration for a sensor in the acquisition schedule.

## Import

```ts
import type { SensorDescriptor } from '@danielsimonjr/physjs';
```

## Details

### TypeScript signatures

```ts
type SensorDescriptor = Timing &
  (
    | {
        readonly type: 'imu';
        readonly accelerometerNoise?: SensorNoise;
        readonly gyroscopeNoise?: SensorNoise;
      }
    | {
        readonly type: 'gnss';
        readonly reference: GnssReference;
        readonly positionNoise?: SensorNoise;
      }
    | {
        readonly type: 'magnetometer';
        readonly fieldWorld: NumericInput;
        readonly geomagnetic?: never;
        readonly noise?: SensorNoise;
      }
    | {
        readonly type: 'magnetometer';
        readonly fieldWorld?: never;
        readonly geomagnetic: GeographicMagneticField;
        readonly noise?: SensorNoise;
      }
    | {
        readonly type: 'lidar';
        readonly options: ScanOptions;
        readonly rangeNoise?: SensorNoise<number>;
      }
    | {
        readonly type: 'radar';
        readonly options: RadarOptions;
        readonly rangeNoise?: SensorNoise<number>;
      }
    | {
        readonly type: 'depth';
        readonly options: DepthOptions;
        readonly depthNoise?: SensorNoise<number>;
      }
  );
```

## See Also

[`createSensorManager`](createSensorManager.md) · [`drainSensorPackets`](drainSensorPackets.md) · [`getSensorStatus`](getSensorStatus.md) · [`restoreSensors`](restoreSensors.md) · [`SensorManager`](SensorManager.md) · [`SensorPacket`](SensorPacket.md)

## Reference

- [Public API index](../../../API.md)
- [Acquisition category index](index.md)
- [`@danielsimonjr/physjs` on npm](https://www.npmjs.com/package/@danielsimonjr/physjs)
- Source [`functions/src/acquisition.ts#L55`](https://github.com/danielsimonjr/PhysJS/blob/bb85edeb38647e925f465c3caf85916799778a55/functions/src/acquisition.ts#L55)

<!-- END GENERATED -->
