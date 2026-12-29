// בקשת התחזית ונרמולה לשעות מקומיות. אין כאן החלטות.
const API = 'https://api.open-meteo.com/v1/forecast';
// שדה רגעי נרשם בשעה שלו. שאר השדות מתארים את השעה שקדמה, ולכן מוזזים שעה אחורה.
const INSTANT = { feels: 'apparent_temperature', temp: 'temperature_2m' };
const PRECEDING = { pop: 'precipitation_probability', rain: 'precipitation', snow: 'snowfall', gust: 'wind_gusts_10m', uv: 'uv_index' };
const FIELDS = [...Object.values(INSTANT), ...Object.values(PRECEDING)];

export function forecastUrl({ lat, lon }) {
  const q = new URLSearchParams({
    latitude: lat, longitude: lon, hourly: FIELDS.join(','),
    past_days: 7, forecast_days: 3, timezone: 'auto', timeformat: 'unixtime',
  });
  return `${API}?${q}`;
}

const formatters = new Map();
/** התאריך והשעה במקום, לפי שעון אמיתי (כולל מעבר קיץ/חורף) */
export function localTime(ms, timeZone) {
  if (!formatters.has(timeZone)) {
    formatters.set(timeZone, new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }));
  }
  const p = Object.fromEntries(formatters.get(timeZone).formatToParts(ms).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}

export function addDays(date, n) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** תשובת ה-API -> { timeZone, days: { 'YYYY-MM-DD': [24 שעות] } }. זורק שגיאה על מבנה לא תקין. */
export function normalize(json) {
  const h = json?.hourly, time = h?.time, timeZone = json?.timezone;
  if (!Array.isArray(time) || !time.length || typeof timeZone !== 'string') throw new Error('bad_data');
  for (const f of FIELDS) {
    if (h[f] !== undefined && (!Array.isArray(h[f]) || h[f].length !== time.length)) throw new Error('bad_data');
  }
  const num = (f, i) => (typeof h[f]?.[i] === 'number' ? h[f][i] : null);
  const days = {};
  time.forEach((t, i) => {
    if (typeof t !== 'number') throw new Error('bad_data');
    const { date, hour } = localTime(t * 1000, timeZone);
    const slot = {};
    for (const [k, f] of Object.entries(INSTANT)) slot[k] = num(f, i);
    for (const [k, f] of Object.entries(PRECEDING)) slot[k] = num(f, i + 1);
    days[date] ??= Array(24).fill(null);
    days[date][hour] ??= slot; // שעה כפולה במעבר לשעון חורף: הראשונה
  });
  return { timeZone, days };
}

export async function fetchWeather(place, signal) {
  const res = await fetch(forecastUrl(place), { signal, referrerPolicy: 'no-referrer' });
  if (!res.ok) throw new Error(`http_${res.status}`);
  return normalize(await res.json());
}
