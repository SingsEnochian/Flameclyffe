# Observer-Situated Reference Frames
## Topocentric calculations and physical-frame discipline

**Status:** implementation proposal with a first reusable low-order astronomy primitive  
**Math spine:** `hearthgate.math-spine/v1.8`  
**Classification:** established coordinate geometry and geodesy; implementation task; precision limitations explicitly stated.

## Decision

Observer-situated reference frames are now a standard available calculation factor wherever the physical quantity depends on observer position, orientation, motion, epoch, or local gravitational conditions. This does not replace geocentric, barycentric, inertial, body-fixed, or other established baselines. It adds explicit transformations between them.

"Topocentric" is the astronomy-specific case: the origin is the observer's actual location on or near a body's surface. The broader method is observer-situated frame selection and transformation.

## Frame-selection rule

Every calculation declares:
- origin and axes (geocentric, barycentric, body-fixed, topocentric, local tangent, inertial, or another named frame);
- epoch and time scale;
- observer state when relevant (geodetic/geocentric position, orientation, velocity, elevation, and uncertainty);
- target state and its source frame;
- transformation model and version;
- units, uncertainty, provenance, and any omitted physical effects.

A value is never silently moved between frames. Compare quantities only after expressing them in a common frame or comparing frame-invariant quantities.

## Core astronomy geometry

For a target position and observer position expressed in the same inertial frame at the same epoch:

```text
rho_topo = r_target_ECI - r_observer_ECI
range = norm(rho_topo)
unit_LOS = rho_topo / range
```

For an Earth observer, geodetic latitude, longitude and ellipsoidal height are converted through WGS-84 to ECEF. Earth rotation maps ECEF to an approximate ECI frame using Greenwich sidereal angle and UT1. The local east-north-up basis then yields azimuth and elevation. Right ascension and declination are derived from the inertial line-of-sight vector.

The first utility is deliberately low-order. It uses GMST with optional DUT1, but does not claim full IAU SOFA/ERFA precision. It omits polar motion, precession-nutation, atmospheric refraction, light-time iteration, and relativistic corrections. Precision applications must use a validated Earth-orientation implementation and state the data source.

## General physical extension

For non-astronomical systems, observer-situated calculations use the physically appropriate transformation:
- Galilean or Lorentz transformations where their assumptions apply;
- rotating-frame transformations for body-fixed or laboratory frames;
- local orthonormal tetrads and proper time where general relativity requires them;
- instrument calibration and coordinate transforms for laboratory measurements.

The observer's location does not alter physical laws. It can alter coordinates, measured projections, signal path, simultaneity conventions, local gravitational potential, and the instrument response. These are not interchangeable effects.

## Hearthgate / PREMAQC integration

The observer-frame descriptor is attached as measurement metadata and lineage, not inserted as an unexplained PREMAQC component. Existing PREMAQC order `P,C,R,E,M,A,Q`, Jacobian `J`, observation coupling `O`, relational state `X_US`, State/Gate Address, and deterministic replay remain intact.

Suggested receipt envelope:

```json
{
  "schema": "hearthgate.observer-frame/v1",
  "math_spine": "hearthgate.math-spine/v1.8",
  "frame": "topocentric",
  "origin": "observer",
  "axes": "local-ENU plus declared inertial frame",
  "epoch": "required",
  "time_scale": "required",
  "observer_state": {},
  "target_state": {},
  "transformation": {},
  "uncertainty": {},
  "source_receipt": "required",
  "assumptions": []
}
```

The actual implementation receipt must preserve full numeric inputs and transformation parameters; the sketch above is a contract, not a populated measurement.

## Application map

- **DEEP Observer / STARWELL:** attach frame and observer metadata to sourced measurements; preserve the raw source state.
- **Three-Moon Orrery / Terra Aeterna:** compute observer-specific moon altitude, azimuth, apparent direction, rise/set, occultation and ring projection. Keep physical orbital dynamics separate from observer projection. Mythic associations remain a labelled cultural/canon layer.
- **CHRONOS / DEEPTime:** distinguish coordinate time, UT1, UTC, and proper time where relevant.
- **IBM quantum work:** record laboratory site, hardware geometry, calibration epoch, timing reference and environmental measurements when supplied. Do not apply celestial/topocentric corrections to qubit results absent a defined physical coupling and testable hypothesis.
- **PHOENIX / Wayglass:** retain frame descriptors, source receipts, uncertainty, transformations and reversible replay. This is metadata and computational infrastructure, not an additional physical force.

## Acceptance tests

1. WGS-84 geodetic-to-ECEF reference values reproduce known values.
2. ECEF-to-ECI rotation preserves vector norm.
3. Topocentric line-of-sight range and ENU angles match independently computed reference cases.
4. Geocentric baseline remains available and unchanged.
5. Frame conversion round-trips within declared numerical tolerance.
6. Invalid coordinates, epochs, units or frame declarations fail loudly.
7. Every derived result carries source receipt, time scale, transformation version, assumptions and uncertainty.
8. No observer correction is applied to a physical model unless the relevant dependence is derived and tested.

## Known implementation limits

The initial JavaScript utility implements WGS-84 site coordinates, GMST/UT1 low-order Earth rotation, ECI line-of-sight, range, azimuth, elevation, right ascension and declination. It is not yet wired into the Three-Moon Orrery, a production ephemeris, the observer measurement ingestion pipeline, or a relativistic solver. Those are subsequent integration tasks, not completed claims.

## Sources and standards to pin before precision release

- IERS Conventions for Earth orientation and time systems.
- IAU SOFA or ERFA for validated astronomical reference-system transformations.
- WGS-84 for geodetic reference geometry.
- IAU standards for precession, nutation and celestial reference systems.

