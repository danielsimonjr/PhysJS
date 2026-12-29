import { writeFileSync } from 'node:fs';
import {
  addBody,
  addCollider,
  captureDepth,
  createImu,
  createWorld,
  encodeRos2Mcap,
  readImu,
  ros2Clock,
  ros2DepthImage,
  ros2Imu,
  ros2JointState,
  ros2Lidar,
  ros2MagneticField,
  ros2NavSatFix,
  ros2Odometry,
  ros2Radar,
  ros2Transforms,
  ros2Twist,
  scanLidar,
  scanRadar,
  step,
} from '@danielsimonjr/physjs';

const world = createWorld({ dims: 3, gravity: [0, 0, 0] });
const body = addBody(world, { type: 'kinematic-velocity', linearVelocity: [1, 0, 0] });
const target = addBody(world, { type: 'static', position: [0, 0, 4] });
addCollider(world, target, { shape: { type: 'sphere', radius: 1 }, density: 1 });
const mount = { body };
const imu = createImu(world, mount);
const link = { parent: 'sim_world', child: 'base_link', body };
const beams = { azimuths: [0, 1], maxRange: 20 };
const records = [];
for (let i = 0; i < 2; i++) {
  step(world, 0.125);
  const time = world.time;
  records.push(
    { topic: '/clock', message: ros2Clock(time) },
    { topic: '/tf', message: ros2Transforms(world, [link]) },
    { topic: '/odom', message: ros2Odometry(world, link) },
    { topic: '/imu', message: ros2Imu('imu_link', readImu(imu)), received: time + 0.005 },
    { topic: '/lidar', message: ros2Lidar('base_link', scanLidar(world, mount, beams)) },
    {
      topic: '/radar',
      message: ros2Radar('base_link', scanRadar(world, mount, { ...beams, carrierHz: 77e9 })),
    },
    {
      topic: '/depth',
      message: ros2DepthImage(
        'optical',
        captureDepth(world, mount, { width: 3, height: 1, verticalFov: 0.8, near: 0.05, far: 20 })
      ),
    },
    // Sample external measurements and control inputs.
    {
      topic: '/mag',
      message: ros2MagneticField('magnetometer', { time, magneticField: [1e-5, 0, -3e-5] }),
    },
    {
      topic: '/fix',
      message: ros2NavSatFix('antenna', { time, latitude: 51.5, longitude: -0.125, altitude: 31 }),
    },
    {
      topic: '/joint_states',
      message: ros2JointState('base_link', {
        time,
        names: ['arm', 'tool'],
        position: [time, -time],
        velocity: [1, -1],
      }),
    },
    { topic: '/cmd_vel', message: ros2Twist(time, [1, 0, 0], [0, 0, 0]) }
  );
}
writeFileSync(process.argv[2] ?? 'physjs.mcap', encodeRos2Mcap(records));
