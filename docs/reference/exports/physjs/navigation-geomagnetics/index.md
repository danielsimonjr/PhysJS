[PhysJS Reference](../../index.md) / Navigation & Geomagnetics

# Navigation & Geomagnetics

<!-- BEGIN GENERATED (api-docs-gen) -->

12 public exports in category **Navigation & Geomagnetics**.

| Export | Kind | Description |
| --- | --- | --- |
| [`enuToGeodetic`](enuToGeodetic.md) | function | Convert metres along a fixed reference tangent plane to an ellipsoidal fix. |
| [`geodeticToEnu`](geodeticToEnu.md) | function | East, north and up displacements in metres, measured in the reference tangent frame. |
| [`GeographicMagneticField`](GeographicMagneticField.md) | interface | Magnetic field expressed in geographic coordinates. |
| [`geomagneticField`](geomagneticField.md) | function | NED vector and field elements at a WGS84 ellipsoidal position. |
| [`GnssReference`](GnssReference.md) | interface | WGS84 geodetic latitude and longitude in degrees. Height above the ellipsoid in metres. |
| [`GnssSample`](GnssSample.md) | interface | Geodetic reading from the navigation sensor. |
| [`MagneticElements`](MagneticElements.md) | interface | Directional and strength components of the magnetic field. |
| [`MagneticModel`](MagneticModel.md) | type | Model inputs for a geomagnetic field calculation. |
| [`MagnetometerSample`](MagnetometerSample.md) | interface | Magnetic field measurement at the sensor. |
| [`readGeomagneticField`](readGeomagneticField.md) | function | Resolve the local magnetic field through ECEF into the fixed world and then the mount. |
| [`readGnss`](readGnss.md) | function | Sample the antenna position and rigid point velocity. Optional ENU position error in metres. |
| [`readMagnetometer`](readMagnetometer.md) | function | Resolve an imposed, uniform world magnetic field (tesla) in instrument axes. |

<!-- END GENERATED -->
