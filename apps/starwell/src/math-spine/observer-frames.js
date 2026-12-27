/**
 * Observer-situated reference-frame utilities for Hearthgate Math Spine v1.8.
 *
 * Astronomy scope: WGS-84 geodetic observer -> ECEF -> approximate ECI using
 * GMST/UT1, then target-relative topocentric line of sight and local ENU angles.
 * This is a transparent low-order model, not a substitute for IAU SOFA/ERFA
 * Earth-orientation transformations when precision astrometry is required.
 */
export const OBSERVER_FRAME_SCHEMA = 'hearthgate.observer-frame/v1';
export const OBSERVER_FRAME_MATH_SPINE = 'hearthgate.math-spine/v1.8';
export const WGS84 = Object.freeze({
  semiMajorAxisKm: 6378.137,
  flattening: 1 / 298.257223563,
});

const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;
const finite = (n, label) => {
  const value = Number(n);
  if (!Number.isFinite(value)) throw new TypeError(`${label} must be finite`);
  return value;
};
const vector3 = (v, label) => {
  if (!Array.isArray(v) || v.length !== 3) throw new TypeError(`${label} must be a 3-vector`);
  return v.map((n, i) => finite(n, `${label}[${i}]`));
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (v) => Math.hypot(v[0], v[1], v[2]);
const rotateZ = ([x, y, z], theta) => [
  x * Math.cos(theta) - y * Math.sin(theta),
  x * Math.sin(theta) + y * Math.cos(theta),
  z,
];

export function julianDateFromUnixMs(unixMs) {
  return finite(unixMs, 'unixMs') / 86400000 + 2440587.5;
}

export function greenwichMeanSiderealTimeRad(unixMs, dut1Seconds = 0) {
  const jdUt1 = julianDateFromUnixMs(unixMs + finite(dut1Seconds, 'dut1Seconds') * 1000);
  const T = (jdUt1 - 2451545.0) / 36525;
  const degrees = 280.46061837
    + 360.98564736629 * (jdUt1 - 2451545.0)
    + 0.000387933 * T * T
    - (T * T * T) / 38710000;
  return ((degrees % 360) + 360) % 360 * DEG;
}

export function geodeticToEcefKm({ latitudeDeg, longitudeDeg, heightM = 0 } = {}) {
  const lat = finite(latitudeDeg, 'latitudeDeg');
  const lon = finite(longitudeDeg, 'longitudeDeg');
  const heightKm = finite(heightM, 'heightM') / 1000;
  if (lat < -90 || lat > 90) throw new RangeError('latitudeDeg must be between -90 and 90');
  const a = WGS84.semiMajorAxisKm;
  const f = WGS84.flattening;
  const e2 = f * (2 - f);
  const phi = lat * DEG;
  const lambda = lon * DEG;
  const sinPhi = Math.sin(phi);
  const cosPhi = Math.cos(phi);
  const N = a / Math.sqrt(1 - e2 * sinPhi * sinPhi);
  return Object.freeze([
    (N + heightKm) * cosPhi * Math.cos(lambda),
    (N + heightKm) * cosPhi * Math.sin(lambda),
    (N * (1 - e2) + heightKm) * sinPhi,
  ]);
}

export function observerEciKm(observer, unixMs, { dut1Seconds = 0 } = {}) {
  const ecef = geodeticToEcefKm(observer);
  return Object.freeze(rotateZ(ecef, greenwichMeanSiderealTimeRad(unixMs, dut1Seconds)));
}

export function topocentricFromEci(targetEciKm, observer, unixMs, {
  dut1Seconds = 0,
  sourceReceipt = null,
  targetId = null,
  observerId = null,
  uncertaintyKm = null,
} = {}) {
  const target = vector3(targetEciKm, 'targetEciKm');
  const site = observerEciKm(observer, unixMs, { dut1Seconds });
  const los = target.map((value, i) => value - site[i]);
  const rangeKm = norm(los);
  if (!(rangeKm > 0)) throw new RangeError('target and observer positions must differ');

  const lat = finite(observer.latitudeDeg, 'observer.latitudeDeg') * DEG;
  const lon = finite(observer.longitudeDeg, 'observer.longitudeDeg') * DEG;
  const theta = greenwichMeanSiderealTimeRad(unixMs, dut1Seconds);
  const eastEcef = [-Math.sin(lon), Math.cos(lon), 0];
  const northEcef = [-Math.sin(lat) * Math.cos(lon), -Math.sin(lat) * Math.sin(lon), Math.cos(lat)];
  const upEcef = [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
  const east = dot(los, rotateZ(eastEcef, theta));
  const north = dot(los, rotateZ(northEcef, theta));
  const up = dot(los, rotateZ(upEcef, theta));
  const azimuthDeg = ((Math.atan2(east, north) * RAD) % 360 + 360) % 360;
  const elevationDeg = Math.atan2(up, Math.hypot(east, north)) * RAD;
  const rightAscensionDeg = ((Math.atan2(los[1], los[0]) * RAD) % 360 + 360) % 360;
  const declinationDeg = Math.atan2(los[2], Math.hypot(los[0], los[1])) * RAD;

  return Object.freeze({
    schema: OBSERVER_FRAME_SCHEMA,
    math_spine: OBSERVER_FRAME_MATH_SPINE,
    frame: 'topocentric',
    reference_frame: 'Earth-centred inertial, GMST/UT1 low-order rotation',
    epoch_unix_ms: finite(unixMs, 'unixMs'),
    time_scale: 'UTC input with optional DUT1 correction to approximate UT1',
    dut1_seconds: finite(dut1Seconds, 'dut1Seconds'),
    earth_model: 'WGS-84',
    observer: Object.freeze({
      id: observerId,
      latitude_deg: finite(observer.latitudeDeg, 'observer.latitudeDeg'),
      longitude_deg: finite(observer.longitudeDeg, 'observer.longitudeDeg'),
      height_m: finite(observer.heightM ?? 0, 'observer.heightM'),
    }),
    target_id: targetId,
    target_eci_km: Object.freeze(target),
    observer_eci_km: site,
    line_of_sight_eci_km: Object.freeze(los),
    range_km: rangeKm,
    azimuth_deg: azimuthDeg,
    elevation_deg: elevationDeg,
    right_ascension_deg: rightAscensionDeg,
    declination_deg: declinationDeg,
    uncertainty_km: uncertaintyKm,
    source_receipt: sourceReceipt,
    assumptions: Object.freeze([
      'target and observer coordinates refer to the same epoch and stated ECI frame',
      'GMST approximation; use IAU Earth-orientation data for precision astrometry',
      'no atmospheric refraction, light-time iteration, polar motion, precession-nutation, or relativistic correction applied',
    ]),
  });
}

export function compareGeocentricAndTopocentric(targetEciKm, observer, unixMs, options = {}) {
  const target = vector3(targetEciKm, 'targetEciKm');
  const geocentricRangeKm = norm(target);
  const topocentric = topocentricFromEci(target, observer, unixMs, options);
  return Object.freeze({
    schema: 'hearthgate.observer-frame-comparison/v1',
    math_spine: OBSERVER_FRAME_MATH_SPINE,
    geocentric: Object.freeze({
      frame: 'geocentric',
      range_km: geocentricRangeKm,
      direction_eci: Object.freeze(target.map((n) => n / geocentricRangeKm)),
    }),
    topocentric,
    differential: Object.freeze({
      range_delta_km: topocentric.range_km - geocentricRangeKm,
      frame_note: 'Direction coordinates are not subtracted across frames; compare only after an explicit common-frame transformation.',
    }),
  });
}
