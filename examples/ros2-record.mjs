import { createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import {
  addBody,
  addCollider,
  createSensorManager,
  createWorld,
  drainSensorPackets,
  ros2Clock,
  ros2JointState,
  ros2Odometry,
  ros2SensorRecord,
  ros2Transforms,
  ros2Twist,
  step,
  streamRos2Mcap,
  updateSensors,
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'kinematic-velocity', linearVelocity: [1, 0, 0] });
const target = addBody(world, { type: 'static', position: [0, 0, 4] });
addCollider(world, target, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const mount = { body };
const link = { parent: 'sim_world', child: 'base_link', body };
const beams = { azimuths: [0, 1], maxRange: 20 };
const manager = createSensorManager(world, [
  { id: 'imu', type: 'imu', mount, rateHz: 8, lag: 0.005 },
  { id: 'lidar', type: 'lidar', mount, rateHz: 8, options: beams },
  { id: 'radar', type: 'radar', mount, rateHz: 8, options: { ...beams, carrierHz: 77e9 } },
  {
    id: 'depth',
    type: 'depth',
    mount,
    rateHz: 8,
    options: { width: 3, height: 1, verticalFov: 0.8, near: 0.05, far: 20 },
  },
  { id: 'mag', type: 'magnetometer', mount, rateHz: 8, fieldWorld: [1e-5, 0, -3e-5] },
  {
    id: 'fix',
    type: 'gnss',
    mount,
    rateHz: 8,
    reference: { latitude: 51.5, longitude: -0.125, altitude: 31 },
  },
]);

function* records() {
  // 50 ticks for two readings, one extra for the second delayed IMU packet.
  for (let tick = 1; tick <= 51; tick++) {
    step(world, 0.005);
    updateSensors(manager);
    const time = world.time;
    if (tick % 25 === 0) {
      yield { topic: '/clock', message: ros2Clock(time) };
      yield { topic: '/tf', message: ros2Transforms(world, [link]) };
      yield { topic: '/odom', message: ros2Odometry(world, link) };
      // Sample external joint and command inputs.
      yield {
        topic: '/joint_states',
        message: ros2JointState('base_link', {
          time,
          names: ['arm', 'tool'],
          position: [time, -time],
          velocity: [1, -1],
        }),
      };
      yield { topic: '/cmd_vel', message: ros2Twist(time, [1, 0, 0], [0, 0, 0]) };
    }
    for (const packet of drainSensorPackets(manager))
      yield ros2SensorRecord(packet, '/' + packet.id, 'base_link');
  }
}

await pipeline(streamRos2Mcap(records()), createWriteStream(process.argv[2] ?? 'physjs.mcap'));
