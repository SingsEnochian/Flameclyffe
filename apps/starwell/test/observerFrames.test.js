import assert from 'node:assert/strict';
import test from 'node:test';
import {
  compareGeocentricAndTopocentric,
  geodeticToEcefKm,
  greenwichMeanSiderealTimeRad,
  observerEciKm,
  topocentricFromEci,
} from '../src/math-spine/observer-frames.js';

const epoch = Date.UTC(2026, 11, 19, 0, 0, 0);

test('WGS-84 equatorial reference point has the expected semi-major-axis radius', () => {
  const ecef = geodeticToEcefKm({ latitudeDeg: 0, longitudeDeg: 0, heightM: 0 });
  assert.ok(Math.abs(ecef[0] - 6378.137) < 1e-9);
  assert.ok(Math.abs(ecef[1]) < 1e-9);
  assert.ok(Math.abs(ecef[2]) < 1e-9);
});

test('sidereal angle is normalized and observer ECI position preserves radius', () => {
  const theta = greenwichMeanSiderealTimeRad(epoch);
  assert.ok(theta >= 0 && theta < 2 * Math.PI);
  const site = observerEciKm({ latitudeDeg: 0, longitudeDeg: 0, heightM: 0 }, epoch);
  assert.ok(Math.abs(Math.hypot(...site) - 6378.137) < 0.01);
});

test('topocentric result returns finite range and local horizon angles', () => {
  const observer = { latitudeDeg: 29.9, longitudeDeg: -81.3, heightM: 5 };
  const site = observerEciKm(observer, epoch);
  const target = [site[0] + 1000, site[1], site[2] + 1000];
  const result = topocentricFromEci(target, observer, epoch, { targetId: 'test-target' });
  assert.equal(result.frame, 'topocentric');
  assert.equal(result.target_id, 'test-target');
  assert.ok(Math.abs(result.range_km - Math.sqrt(2_000_000)) < 1e-6);
  assert.ok(result.azimuth_deg >= 0 && result.azimuth_deg < 360);
  assert.ok(result.elevation_deg >= -90 && result.elevation_deg <= 90);
});

test('comparison preserves geocentric baseline and reports a topocentric differential', () => {
  const observer = { latitudeDeg: 29.9, longitudeDeg: -81.3, heightM: 5 };
  const site = observerEciKm(observer, epoch);
  const target = [site[0] + 384400, site[1] + 1000, site[2] + 500];
  const result = compareGeocentricAndTopocentric(target, observer, epoch);
  assert.equal(result.geocentric.frame, 'geocentric');
  assert.equal(result.topocentric.frame, 'topocentric');
  assert.ok(result.geocentric.range_km > result.topocentric.range_km);
  assert.ok(Math.abs(result.differential.range_delta_km) > 0);
});

test('invalid observer coordinates and coincident target are rejected', () => {
  assert.throws(() => geodeticToEcefKm({ latitudeDeg: 91, longitudeDeg: 0 }), RangeError);
  const observer = { latitudeDeg: 29.9, longitudeDeg: -81.3, heightM: 5 };\n  const site = observerEciKm(observer, epoch);\n  assert.throws(() => topocentricFromEci(site, observer, epoch), RangeError);
});
