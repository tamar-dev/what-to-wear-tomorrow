// מנוע ההמלצה: פונקציה טהורה. בלי רשת, בלי שעון, בלי DOM ובלי עברית.
// hours: מערך של 24 שעות מקומיות. כל שעה h מתארת את הטווח [h, h+1):
//   { feels, temp, pop, rain, snow, gust, uv }; ערך חסר = null.

export const PARTS = [
  { id: 'morning', from: 7, to: 10, pick: Math.min },
  { id: 'noon', from: 10, to: 17, pick: Math.max },
  { id: 'evening', from: 17, to: 21, pick: Math.min },
];
export const DAY_END = 21;
const NIGHT = { id: 'night', from: DAY_END, to: 24, pick: Math.min }; // רק כש-endHour הוא 24

/** עיגול לשלם, חצי מתרחק מאפס (Math.round לא מתאים לשליליים) */
export const round = (x) => (Math.sign(x) * Math.round(Math.abs(x))) || 0;
const r1 = (x) => Math.round((x + Number.EPSILON) * 10) / 10;
const has = (v) => typeof v === 'number' && Number.isFinite(v);
const vals = (hs, k) => hs.map((h) => h?.[k]).filter(has);
const sum = (a) => a.reduce((x, y) => x + y, 0);
const max = (a, none) => (a.length ? Math.max(...a) : none);
const range = (hours, from, to, start) => {
  const out = [];
  for (let h = Math.max(from, start); h < to; h++) out.push(hours?.[h] ?? null);
  return out;
};

function amount(mm, hourMax, th) {
  if (mm >= th.rain_mm_heavy || hourMax >= th.rain_mm_heavy_hour) return 'heavy';
  if (mm >= th.rain_mm_medium) return 'medium';
  if (mm >= th.rain_mm_yes) return 'light';
  return 'drops';
}

/**
 * שעה משוערת לגשם, רק כשרוב הגשם יורד ברצף אחד (עם הפסקה של שעה לכל היותר).
 * spans: טווחי שעות רצופים [מ, עד). from = null: כבר יורד עכשיו או התחיל לפני הטווח. to = null: נמשך אחרי הטווח.
 */
function rainHours(hours, spans, now, th) {
  const wet = (s) => has(s?.rain) && s.rain >= th.rain_mm_hour && !(has(s.pop) && s.pop < th.rain_prob_maybe);
  const maybeWet = (h) => !has(hours?.[h]?.rain) || wet(hours[h]);
  const runs = [];
  let total = 0;
  for (const [a, b] of spans) {
    let run = null;
    for (let h = a; h < b; h++) {
      const s = hours?.[h], mm = has(s?.rain) ? s.rain : 0;
      total += mm;
      if (!wet(s)) continue;
      if (run && h - run.to <= 1) { run.to = h + 1; run.mm += mm; } else runs.push(run = { from: h, to: h + 1, mm });
    }
  }
  const main = runs.sort((x, y) => y.mm - x.mm)[0];
  if (!main || main.mm < total * th.rain_main_share) return null;
  if (main.to - main.from >= 12) return null; // כל היום, אין שעה לציין
  const from = (now > 0 && main.from === now) || maybeWet(main.from - 1) ? null : main.from, to = maybeWet(main.to) ? null : main.to;
  return from === null && to === null ? null : { from, to };
}

/** P === null: אין הסתברות, מחליטים לפי כמות */
function umbrellaLevel(P, R, th) {
  if (P === null) return R >= th.rain_mm_alone ? 'yes' : R >= th.rain_mm_yes ? 'maybe' : 'no';
  if (P >= th.rain_prob_yes && R >= th.rain_mm_yes) return 'yes';
  if (P >= th.rain_prob_maybe || R >= th.rain_mm_alone) return 'maybe';
  return 'no';
}

/** סיכום טמפרטורה וגשם לכל חלק יום שנותר. null = חסרים נתונים. */
function summarize(hours, start, end = DAY_END) {
  const parts = [];
  for (const p of end > DAY_END ? [...PARTS, NIGHT] : PARTS) {
    const hs = range(hours, p.from, p.to, start);
    if (!hs.length) continue;
    const feels = vals(hs, 'feels');
    if (hs.length - feels.length > (hs.length >= 3 ? 1 : 0)) return null;
    const rain = vals(hs, 'rain');
    parts.push({
      part: p.id,
      feels: round(p.pick(...feels)),
      rainProb: max(vals(hs, 'pop'), null),
      rainMm: rain.length === hs.length ? r1(sum(rain)) : null,
      gust: max(vals(hs, 'gust').map(round), null),
      uv: max(vals(hs, 'uv').map(round), null),
    });
  }
  return parts;
}

function compare(hours, base, start, end, ctx, th) {
  const a = range(hours, 7, end, start);
  const b = range(base, 7, end, start);
  const pairs = a.map((h, i) => [h?.feels, b[i]?.feels]).filter(([x, y]) => has(x) && has(y));
  const baseParts = summarize(base, start, end);
  if (!baseParts || pairs.length < a.length - 2) return { kind: 'none' };
  const delta = round(r1(sum(pairs.map(([x, y]) => x - y)) / pairs.length));
  const diff = (id) => {
    const x = ctx.parts.find((p) => p.part === id), y = baseParts.find((p) => p.part === id);
    return x && y ? x.feels - y.feels : 0;
  };
  const m = diff('morning'), n = diff('noon');
  const rainBase = vals(b, 'rain');
  let rain = null;
  if (rainBase.length === b.length) {
    const wasWet = r1(sum(rainBase)) >= th.rain_mm_yes;
    const dry = (ctx.certainty === 'no' || (ctx.certainty === 'probably_no' && ctx.R < th.rain_mm_yes)) && ctx.night.level === 'no';
    if (ctx.umbrella === 'yes' && !wasWet) rain = 'added';
    else if (dry && wasWet) rain = 'dropped';
  }
  const flip = m * n < 0 && Math.abs(m) >= th.flip_from && Math.abs(n) >= th.flip_from;
  const size = Math.abs(delta);
  const kind = flip ? (m < 0 ? 'flip_cold_morning' : 'flip_warm_morning')
    : size <= th.same_delta ? 'same'
    : (size >= th.much_delta_from ? 'much_' : 'bit_') + (delta < 0 ? 'colder' : 'warmer');
  return { kind, delta, morning: m, noon: n, rain };
}

/**
 * יום שלם (7:00 עד 21:00) לעומת היום. delta > 0: היום ההוא היה חם יותר מהיום.
 * null = חסרים נתונים. rain: null = יבש.
 */
export function pastDay(hours, today, th) {
  const parts = summarize(hours, 0);
  if (!parts) return null;
  const a = range(hours, 7, DAY_END, 0), b = range(today, 7, DAY_END, 0);
  const pairs = a.map((h, i) => [h?.feels, b[i]?.feels]).filter(([x, y]) => has(x) && has(y));
  const delta = pairs.length < a.length - 2 ? null : round(r1(sum(pairs.map(([x, y]) => x - y)) / pairs.length));
  const rain = vals(a, 'rain'), mm = r1(sum(rain));
  return {
    feels: parts.map((p) => p.feels),
    rainKnown: rain.length === a.length,
    rain: mm > 0 ? amount(mm, r1(max(rain, 0)), th) : null,
    delta,
    same: delta !== null && Math.abs(delta) <= th.same_delta,
  };
}

/** המעלות הכי נמוכות והכי גבוהות ביממה כולה, מחצות עד חצות. null = חסרות יותר משעה */
export function wholeDay(hours) {
  const t = vals(range(hours, 0, 24, 0), 'temp').map(round);
  return t.length < 23 ? null : { min: Math.min(...t), max: Math.max(...t) };
}

/** יום רחוק: אותה תשובה בלשון פחות בטוחה, ובלי שעות גשם */
export function soften(r) {
  if (r.status !== 'ok') return r;
  const certainty = { yes: 'probably_yes', no: 'probably_no', snow: 'maybe_snow' }[r.rain.certainty] ?? r.rain.certainty;
  return {
    ...r,
    alerts: r.alerts.map((a) => (a === 'snow' ? 'maybe_snow' : a)),
    rain: { ...r.rain, certainty, hours: null, when: null },
    night: { ...r.night, hours: null, level: r.night.level === 'no' ? 'no' : 'maybe' },
  };
}

/** גשם מחוץ לשעות היום: ב-0:00 עד 7:00 ומ-end עד חצות. early: רובו לפני 7:00 */
function nightRain(hours, fromHour, end, th) {
  const early = range(hours, 0, 7, fromHour), all = [...early, ...range(hours, end, 24, fromHour)];
  const rain = vals(all, 'rain'), mm = r1(sum(rain));
  const night = { level: umbrellaLevel(max(vals(all, 'pop'), null), mm, th), amount: null, snow: false, hours: null, early: false, known: rain.length === all.length };
  if (night.level !== 'no') {
    night.amount = amount(mm, r1(max(rain, 0)), th);
    night.snow = r1(sum(vals(all, 'snow'))) >= th.snow_cm_from;
    night.hours = rainHours(hours, [[fromHour, 7], [Math.max(end, fromHour), 24]], fromHour, th);
    night.early = mm > 0 && sum(vals(early, 'rain')) >= mm * th.rain_main_share;
  }
  return night;
}

/**
 * @param {{hours:Array, fromHour?:number, endHour?:number, compareTo?:Array<{id:string,hours:Array}>}} input
 *   fromHour: ב"היום", השעה העגולה הנוכחית; ב"מחר", 0.
 *   endHour: סוף היום. 21, או 24 כש"היום" מוצג בערב.
 */
export function recommend({ hours, fromHour = 0, endHour = DAY_END, compareTo = [] }, th) {
  const day = range(hours, 7, endHour, fromHour);
  const parts = day.length ? summarize(hours, fromHour, endHour) : null;
  if (!parts || parts.some((p) => p.rainMm === null)) return { status: 'no_data' };

  // --- נתוני היום ---
  const T = parts.map((p) => p.feels);
  const X = round(Math.max(...vals(day, 'feels'), ...vals(day, 'temp')));
  const pops = vals(day, 'pop');
  const P = max(pops, null);
  const partialP = pops.length < day.length;
  const R = r1(sum(vals(day, 'rain')));
  const H = r1(max(vals(day, 'rain'), 0));
  const S = r1(sum(vals(day, 'snow')));
  const G = max(vals(day, 'gust'), 0);
  const UV = max(vals(day, 'uv'), 0);
  const snow = S >= th.snow_cm_from;
  const umbrella = umbrellaLevel(P, R, th);

  // --- לילה: משפיע רק על תשובת הגשם ---
  const night = nightRain(hours, fromHour, endHour, th);

  // --- אזהרות ופריטים ---
  const alerts = [], items = [], notes = [];
  const partIds = (test) => {
    const ids = parts.filter((_, i) => test(i)).map((p) => p.part);
    return ids.length === parts.length ? null : ids; // null = כל היום
  };
  const sureSnow = snow && P !== null && P >= th.rain_prob_yes;
  if (X >= th.heavy_heat_from) alerts.push('heat');
  if (snow) { alerts.push(sureSnow ? 'snow' : 'maybe_snow'); items.push({ id: 'boots', parts: null }); }
  if (G >= th.gust_from) alerts.push(umbrella === 'no' ? 'wind' : 'wind_umbrella');

  const LAYER = [null, 'sweater', 'coat'];
  const layers = T.map((t) => (snow || t < th.coat_below ? 2 : t < th.sweater_below ? 1 : 0));
  const first = layers[0];
  if (first) {
    items.push({ id: LAYER[first], parts: layers.includes(0) ? partIds((i) => layers[i] > 0 && layers[i] <= first) : null });
  }
  if (layers.some((l) => l > first)) {
    items.push({ id: LAYER[Math.max(...layers)], parts: partIds((i) => layers[i] > first) });
  }
  const rainAmount = amount(R, H, th);
  if (umbrella !== 'no') {
    items.push({ id: 'umbrella', level: umbrella, small: umbrella === 'maybe' && !['medium', 'heavy'].includes(rainAmount), parts: null });
  }
  if (fromHour < DAY_END && (X >= th.hot_from || (UV >= th.uv_from && umbrella !== 'yes' && T.some((t) => t >= th.sun_feels_from)))) items.push({ id: 'sun', parts: null });
  if (T.some((t) => t < th.very_cold_below)) items.push({ id: 'warm', parts: partIds((i) => T[i] < th.very_cold_below) });
  if (X >= th.hot_from) notes.push(items.some((i) => i.id === 'sweater' || i.id === 'coat') ? 'light_under' : 'light_clothes');

  // --- תשובת הגשם ---
  let certainty, amt = rainAmount;
  if (snow) {
    certainty = sureSnow ? 'snow' : 'maybe_snow';
    const wet = r1(Math.max(0, R - S / 0.7)); // 7 ס"מ שלג = כ-10 מ"מ מים
    amt = wet >= th.rain_mm_medium ? amount(wet, 0, th) : null;
  } else if (umbrella === 'yes') certainty = P !== null && P >= th.rain_sure_prob && !partialP ? 'yes' : 'probably_yes';
  else if (umbrella === 'maybe') certainty = 'maybe';
  else {
    certainty = P !== null && P < th.rain_none_prob_below && R < th.rain_mm_yes && !partialP && night.known ? 'no' : 'probably_no';
    if (R < th.rain_mm_yes) amt = null;
  }
  let when = null;
  if (R > 0 && umbrella !== 'no') {
    const mm = parts.map((p) => p.rainMm);
    when = parts.length > 1 && mm.every((x) => x >= th.rain_mm_yes) ? 'all_day' : parts[mm.indexOf(Math.max(...mm))].part;
  }

  // --- טווח המעלות לתצוגה. feels רק כשהוא שונה מהמעלות עצמן ---
  const span = (k) => { const a = vals(day, k).map(round); return a.length === day.length ? { min: Math.min(...a), max: Math.max(...a) } : null; };
  const temp = span('temp'), felt = span('feels');
  const differs = temp && felt && Math.max(Math.abs(temp.min - felt.min), Math.abs(temp.max - felt.max)) >= th.feels_gap_from;
  const degrees = { temp, feels: differs || !temp ? felt : null };

  const ctx = { parts, R, umbrella, certainty, night };
  return {
    status: 'ok', alerts, items, notes, parts, hottest: X, degrees, night,
    rain: { certainty, amount: amt, when, hours: umbrella === 'no' ? null : rainHours(hours, [[Math.max(7, fromHour), endHour]], fromHour, th) },
    comparisons: compareTo.map((c) => ({ id: c.id, ...compare(hours, c.hours, fromHour, endHour, ctx, th) })),
  };
}
