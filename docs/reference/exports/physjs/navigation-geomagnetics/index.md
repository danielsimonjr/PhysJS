[PhysJS Reference](../../index.md) / Navigation & Geomagnetics

# Navigation & Geomagnetics

<!-- BEGIN GENERATED (api-docs-gen) -->

12 public exports in category **Navigation & Geomagnetics**.

| Export | Kind | Description |
| --- | --- | --- |
| [`enuToGeodetic`](enuToGeodetic.md) | function | `enuToGeodetic(reference, enu)` converts a local `[east, north, up]` displacement in metres on the WGS84 tangent plane at `reference` into a |
| [`geodeticToEnu`](geodeticToEnu.md) | function | `geodeticToEnu(reference, point)` returns the `[east, north, up]` displacement in metres of WGS84 position `point` measured in the local tan |
| [`GeographicMagneticField`](GeographicMagneticField.md) | interface | Magnetic field expressed in geographic coordinates. |
| [`geomagneticField`](geomagneticField.md) | function | `geomagneticField(point, model)` evaluates Earth's main magnetic field in local north-east-down (NED) coordinates at WGS84 position `point`  |
| [`GnssReference`](GnssReference.md) | interface | WGS84 geodetic latitude and longitude in degrees. Height above the ellipsoid in metres. |
| [`GnssSample`](GnssSample.md) | interface | Geodetic reading from the navigation sensor. |
| [`MagneticElements`](MagneticElements.md) | interface | Directional and strength components of the magnetic field. |
| [`MagneticModel`](MagneticModel.md) | type | Model inputs for a geomagnetic field calculation. |
| [`MagnetometerSample`](MagnetometerSample.md) | interface | Magnetic field measurement at the sensor. |
| [`readGeomagneticField`](readGeomagneticField.md) | function | `readGeomagneticField(world, mount, source)` evaluates Earth's position-dependent magnetic field at the world pose of `mount`, rotates it th |
| [`readGnss`](readGnss.md) | function | `readGnss(world, mount, reference, positionErrorEnu?)` samples the world position and rigid-point velocity of an antenna mounted on `mount.b |
| [`readMagnetometer`](readMagnetometer.md) | function | `readMagnetometer(world, mount, fieldWorld)` resolves a uniform world magnetic flux density vector `fieldWorld` (tesla) into the instrument  |

<!-- END GENERATED -->
