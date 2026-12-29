import test from 'node:test';
import assert from 'node:assert/strict';
import { normalize, localTime, addDays, forecastUrl } from '../docs/weather.js';
import { parsePlaces, spellings, localPlaces } from '../docs/place.js';

const TZ = 'Asia/Jerusalem', HOUR = 3600;
function api(startIso, n, tz = TZ) {
  const t0 = Date.parse(startIso) / 1000, idx = [...Array(n).keys()];
  const hourly = { time: idx.map((i) => t0 + i * HOUR) };
  for (const f of ['apparent_temperature', 'temperature_2m', 'precipitation', 'precipitation_probability', 'snowfall', 'wind_gusts_10m', 'uv_index']) hourly[f] = idx.slice();
  return { timezone: tz, hourly };
}

test('שדות של "השעה שקדמה" מוזזים שעה אחורה', () => {
  const d = normalize(api('2026-12-29T22:00:00Z', 48)).days['2026-12-30']; // חצות בישראל
  assert.equal(d[7].feels, 7);
  assert.equal(d[7].rain, 8);
  assert.equal(d[23].rain, 24);
});
test('מעבר לשעון קיץ וחורף: אין שעות יום חסרות', () => {
  for (const [from, day] of [['2027-03-25T00:00:00Z', '2027-03-26'], ['2027-10-30T00:00:00Z', '2027-10-31']]) {
    const d = normalize(api(from, 96)).days[day];
    for (let h = 7; h < 21; h++) assert.ok(d[h], `${day} ${h}`);
  }
});
test('אזור זמן של חצי שעה', () => assert.ok(normalize(api('2026-12-29T00:00:00Z', 60, 'Asia/Kolkata')).days['2026-12-30'].every(Boolean)));
test('מבנה לא תקין נזרק', () => {
  const a = api('2026-12-29T22:00:00Z', 24); a.hourly.precipitation.pop();
  for (const x of [null, {}, a, { timezone: TZ, hourly: { time: [] } }]) assert.throws(() => normalize(x));
});
test('שדה שלם חסר נשאר null', () => { const a = api('2026-12-29T22:00:00Z', 24); delete a.hourly.uv_index; assert.equal(normalize(a).days['2026-12-30'][8].uv, null); });
test('תאריך ושעה מקומיים', () => {
  assert.deepEqual(localTime(Date.parse('2026-12-29T22:30:00Z'), TZ), { date: '2026-12-30', hour: 0 });
  assert.equal(addDays('2026-12-31', 1), '2027-01-01'); assert.equal(addDays('2027-01-03', -7), '2026-12-27');
});
test('כתובת הבקשה', () => {
  const q = new URL(forecastUrl({ lat: 31.78, lon: 35.22 })).searchParams;
  assert.equal(q.get('past_days'), '7'); assert.equal(q.get('forecast_days'), '3'); assert.equal(q.get('hourly').split(',').length, 7);
});
test('חיפוש מקום', () => {
  assert.deepEqual(spellings('קריית גת'), ['קריית גת', 'קרית גת']); assert.deepEqual(spellings('קרית גת'), ['קרית גת', 'קריית גת']); assert.deepEqual(spellings('חיפה'), ['חיפה']);
  assert.deepEqual(parsePlaces({}), []);
  const r = parsePlaces({ results: [{ name: 'חיפה', latitude: 32.81841, longitude: 34.9885, admin1: 'מחוז חיפה', country: 'ישראל', feature_code: 'PPLA' }, { name: 'שדה תעופה', latitude: 1, longitude: 1, feature_code: 'AIRP' }] });
  assert.deepEqual(r, [{ name: 'חיפה', area: 'מחוז חיפה, ישראל', lat: 32.82, lon: 34.99 }]);
});
test('ישראל תחילה, ויישובים שחסרים בחיפוש', () => {
  const c = (name, country_code, latitude) => ({ name, country_code, latitude, longitude: 1, feature_code: 'PPL' });
  assert.deepEqual(parsePlaces({ results: [c('ערד', 'RO', 46), c('ערדקה', 'EG', 27), c('ערד', 'IL', 31)] }).map((p) => p.lat), [31, 46, 27]);
  for (const q of ['מודיעין עילית', 'מודיעין-עילית', 'ביתר', 'אלעד', 'קריית ים', 'קרית ים', 'כפר חבד', 'כפר חב״ד']) assert.equal(localPlaces(q).length, 1, q);
});
