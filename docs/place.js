// מיקום וחיפוש. הקואורדינטות המדויקות אינן יוצאות מהקובץ הזה.
const API = 'https://geocoding-api.open-meteo.com/v1/search';
const coarse = (x) => Math.round(x * 100) / 100; // כ-1 ק"מ

export const SUGGESTED = [
  { name: 'ירושלים', area: 'ישראל', lat: 31.78, lon: 35.22 },
  { name: 'תל אביב', area: 'ישראל', lat: 32.08, lon: 34.78 },
  { name: 'חיפה', area: 'ישראל', lat: 32.8, lon: 34.99 },
  { name: 'באר שבע', area: 'ישראל', lat: 31.25, lon: 34.79 },
  { name: 'אילת', area: 'ישראל', lat: 29.56, lon: 34.95 },
];

// יישובים שחיפוש בעברית ב-Open-Meteo לא מוצא (נבדק 29.12.2026). קואורדינטות: GeoNames,
// פרט לביתר עילית ולכפר חב"ד, שנרשמו בקירוב.
const EXTRA = [
  ['מודיעין עילית', 31.93, 35.04], ['ביתר עילית', 31.7, 35.12], ['אלעד', 32.05, 34.96], ['נהריה', 33.01, 35.1],
  ['ראש העין', 32.1, 34.95], ['יהוד', 32.03, 34.89], ['קריית ים', 32.85, 35.07], ['יקנעם עילית', 32.65, 35.09],
  ['קצרין', 32.99, 35.69], ['תפרח', 31.33, 34.68], ['כפר חב"ד', 31.99, 34.85], ['מעלה אדומים', 31.78, 35.3],
  ['אריאל', 32.11, 35.18], ['אפרת', 31.65, 35.15], ['גבעת זאב', 31.86, 35.17], ['עמנואל', 32.16, 35.14],
  ['כוכב יעקב', 31.88, 35.24], ['תל ציון', 31.88, 35.24], ['בית אל', 31.94, 35.22], ['קרני שומרון', 32.17, 35.1],
].map(([name, lat, lon]) => ({ name, area: '', lat, lon }));

const norm = (s) => s.replace(/קריית/g, 'קרית').replace(/["'״׳]/g, '').replace(/[-־\s]+/g, ' ').trim();
export const localPlaces = (q) => EXTRA.filter((p) => norm(p.name).startsWith(norm(q)));

export const samePlace = (a, b) => !!a && !!b && a.lat === b.lat && a.lon === b.lon;

export function locate() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('no_geo'));
    const timer = setTimeout(() => reject(new Error('timeout')), 8000);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        clearTimeout(timer);
        if (coords.accuracy > 50000) return reject(new Error('inaccurate'));
        resolve({ mine: true, name: '', area: '', lat: coarse(coords.latitude), lon: coarse(coords.longitude) });
      },
      (e) => { clearTimeout(timer); reject(e); },
      { timeout: 8000, maximumAge: 10 * 60 * 1000 },
    );
  });
}

/** האם מותר לעדכן מיקום בלי להקפיץ בקשת הרשאה */
export async function locationAllowed() {
  try { return (await navigator.permissions.query({ name: 'geolocation' })).state === 'granted'; } catch { return false; }
}

export const cleanQuery = (s) => s.normalize('NFC').trim().replace(/\s+/g, ' ');
export const spellings = (q) => [q, q.includes('קריית') ? q.replace(/קריית/g, 'קרית') : q.replace(/קרית/g, 'קריית')].filter((x, i, a) => a.indexOf(x) === i);

export function parsePlaces(json) {
  const seen = new Set(), out = [];
  const near = (r) => (r.country_code === 'IL' || r.country_code === 'PS' ? 0 : 1); // ישראל תחילה, והשאר בסדר המקורי
  for (const r of [...(json?.results ?? [])].sort((a, b) => near(a) - near(b))) {
    if (typeof r.latitude !== 'number' || typeof r.longitude !== 'number' || !r.name) continue;
    if (r.feature_code && !r.feature_code.startsWith('PPL')) continue;
    const p = { name: String(r.name), area: [r.admin1, r.country].filter(Boolean).join(', '), lat: coarse(r.latitude), lon: coarse(r.longitude) };
    const key = `${p.lat},${p.lon}`;
    if (!seen.has(key)) { seen.add(key); out.push(p); }
  }
  return out.slice(0, 5);
}

export async function searchPlaces(query, signal) {
  const local = localPlaces(query);
  try {
    for (const name of spellings(query)) {
      const res = await fetch(`${API}?${new URLSearchParams({ name, count: 10, language: 'he', format: 'json' })}`, { signal, referrerPolicy: 'no-referrer' });
      if (!res.ok) throw new Error(`http_${res.status}`);
      const found = parsePlaces(await res.json());
      if (found.length) return [...local, ...found.filter((f) => !local.some((l) => norm(l.name) === norm(f.name)))].slice(0, 5);
    }
  } catch (e) {
    if (!local.length || signal?.aborted) throw e;
  }
  return local.slice(0, 5);
}
