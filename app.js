import { thresholds as th, forPerson, AGES, FEELS } from './thresholds.js?v=5';
import { recommend, soften, wholeDay, pastDay, PARTS, DAY_END } from './engine.js?v=5';
import { fetchWeather, localTime, addDays } from './weather.js?v=5';
import { SUGGESTED, samePlace, locate, locationAllowed, cleanQuery, searchPlaces } from './place.js?v=5';
import { load, save, wipe } from './store.js?v=5';
import { AGE, PART, FEEL, feelAsk, feelNote, tipText, alertText, itemsFor, itemName, itemParts, rainText, noteTexts, dayWords, compareText, compareDetail, pastRain, pastDelta, shortRain, nowSpan, rainHoursText, greeting } from './text.js?v=5';
import { ART, PIN, MOON, SUN, DOWN, FLAKE, WIND, HOT, NONET, FACE, COLD, WARM, rainArt, thermo } from './art.js?v=5';

const MINUTE = 60e3, FRESH = 60 * MINUTE, USABLE = 12 * 60 * MINUTE, TIMEOUT = 10e3;
const $ = (s) => document.querySelector(s);
const app = $('#app'), dlg = $('#dlg'), box = $('#q');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const num = (n, unit = '') => (n === null ? '–' : `<bdi dir="ltr">${n < 0 ? '\u2212' + -n : n}${unit}</bdi>`);
const dateFmt = (date, o) => new Date(`${date}T12:00:00Z`).toLocaleDateString('he-IL', { ...o, timeZone: 'UTC' });
const weekday = (date) => dateFmt(date, { weekday: 'long' }).replace('יום שבת', 'שבת');
let sayTimer;
const say = (t) => { clearTimeout(sayTimer); $('#live').textContent = ''; sayTimer = setTimeout(() => { $('#live').textContent = t; }, 60); };

// למי מלבישים. "קר/חם יותר" נשמר לכל גיל בנפרד: לתינוק יכול להיות חם ולמבוגר קר.
function readWho(saved) {
  const feels = {};
  for (const a of Object.keys(AGES)) feels[a] = Object.hasOwn(FEELS, saved?.feels?.[a] ?? '') ? saved.feels[a] : 'normal';
  return { age: Object.hasOwn(AGES, saved?.age ?? '') ? saved.age : 'adult', feels };
}

const state = {
  who: readWho(load('who')),
  place: load('place'),
  data: load('data'), // { lat, lon, at, timeZone, days }
  chosenDay: null, // null = היום. בחירה ידנית: 'today' / 'tomorrow' / תאריך
  compareId: null, // null = ברירת המחדל
  pickOpen: false,
  weekOpen: false,
  advanced: load('adv') === true,
  stale: '', // הודעה כשהרענון נכשל
  shownDate: null,
};
let seq = 0, pending = null;

// ---------- נתונים ----------
const usable = () => state.data && samePlace(state.data, state.place) && Date.now() - state.data.at < USABLE;

const WEEK = 7; // היום ועוד 6
/** נתונים שנשמרו בגרסה קודמת של האתר קצרים משבוע */
const fresh = () => Date.now() - state.data.at < FRESH && !!state.data.days[addDays(localTime(Date.now(), state.data.timeZone).date, WEEK - 1)];
const feel = () => state.who.feels[state.who.age];

function view() {
  const mine = forPerson({ age: state.who.age, feel: feel() });
  const { timeZone, days } = state.data;
  const now = localTime(Date.now(), timeZone);
  if (/^\d/.test(state.chosenDay ?? '') && state.chosenDay <= now.date) state.chosenDay = null; // היום שנבחר הגיע או עבר
  const tomorrow = addDays(now.date, 1), chosen = state.chosenDay ?? 'today';
  const date = chosen === 'today' ? now.date : chosen === 'tomorrow' ? tomorrow : chosen;
  const id = date === now.date ? 'today' : date === tomorrow ? 'tomorrow' : 'later';
  const refs = [...(id === 'today' ? [] : [{ id: 'today', date: now.date }]), ...(id === 'later' ? [] : [{ id: 'yesterday', date: addDays(now.date, -1) }])];
  const evening = now.hour >= th.evening_from, tillMidnight = id === 'today' && evening; // היום נגמר בחצות
  const normal = forPerson({ age: state.who.age, feel: 'normal' });
  const sameItems = (a, b) => JSON.stringify(a.items) === JSON.stringify(b.items);
  const far = addDays(now.date, th.far_from_days);
  const forDay = (d, compareTo = [], person = mine) => {
    const today = d === now.date;
    const r = recommend({ hours: days[d], fromHour: today ? now.hour : 0, endHour: today && evening ? 24 : DAY_END, compareTo: compareTo.map((c) => ({ id: c.id, hours: days[c.date] })) }, person);
    return d >= far ? soften(r) : r;
  };
  const result = forDay(date, refs);
  const tip = (r) => (r.status === 'ok' ? tipText(r, { age: state.who.age }) : '');
  const note = result.status === 'ok' ? feelNote(feel(), sameItems(result, forDay(date, [], normal))) : '';
  // מהערב: גם מחר, מתחת להיום
  let next = null;
  if (tillMidnight) {
    const t = forDay(tomorrow, [{ id: 'today', date: now.date }]);
    if (t.status === 'ok') next = { date: tomorrow, result: t, tip: tip(t) };
  }
  const week = Array.from({ length: WEEK }, (_, n) => addDays(now.date, n)).map((d) => ({ date: d, result: forDay(d) }));
  return { id, date, now, result, tip: tip(result), note, next, week, tillMidnight };
}

async function refresh({ quiet = false, fallback = null } = {}) {
  pending?.abort();
  const my = ++seq, ctl = (pending = new AbortController());
  const timer = setTimeout(() => ctl.abort(), TIMEOUT);
  const place = state.place;
  if (!quiet) loadingScreen();
  try {
    const data = await fetchWeather(place, ctl.signal);
    if (my !== seq) return;
    state.data = { lat: place.lat, lon: place.lon, at: Date.now(), ...data };
    state.stale = '';
    save('data', state.data);
    render(!quiet);
  } catch {
    if (my !== seq) return;
    if (fallback) { state.place = fallback; save('place', fallback); }
    if (usable()) {
      state.stale = navigator.onLine ? 'לא הצלחנו לעדכן.' : 'אין חיבור.';
      render(!quiet);
    } else problem();
  } finally { clearTimeout(timer); }
}

/** מציג מה שיש, ומרענן אם צריך */
function open() {
  if (usable()) {
    render();
    if (!fresh()) refresh({ quiet: true });
  } else refresh();
}

function choose(place) {
  state.place = place;
  Object.assign(state, { chosenDay: null, compareId: null, pickOpen: false, stale: '' });
  save('place', place);
  if (!place.mine) save('recent', [place, ...(load('recent') ?? []).filter((p) => !samePlace(p, place))].slice(0, 3));
  if (dlg.open) dlg.close();
  if (usable() && fresh()) { seq++; pending?.abort(); render(true); } else refresh();
}

async function useMine() {
  if (dlg.open) dlg.close();
  pending?.abort();
  const my = ++seq;
  loadingScreen();
  try {
    const place = await locate();
    if (my === seq) choose(place);
  } catch {
    if (my !== seq) return;
    if (state.place) open(); else welcome();
    openDialog({ denied: true });
  }
}

// ---------- מסכים ----------
const tag = (t) => (t ? `<span class="for">${/^ל(ערב|לילה)$/.test(t) ? MOON : SUN}${t}</span>` : '');
function itemArt(i) {
  if (state.who.age === 'baby') { if (i.id === 'umbrella') return ART.stroller; if (i.id === 'sun') return ART.babysun; }
  return ART[i.level === 'maybe' ? 'maybe' : i.id === 'umbrella' ? 'umb' : i.id];
}
function itemHtml(i) {
  const maybe = i.level === 'maybe';
  return `<li><div class="art ${maybe ? 'maybe-art' : ''}">${itemArt(i)}</div><span class="name">${itemName(i, state.who.age)}</span>${tag(itemParts(i))}${maybe ? '<span class="maybe-tag"><span aria-hidden="true">?</span>אולי</span>' : ''}</li>`;
}
function rackHtml(all, alerts) {
  const items = itemsFor(all, state.who.age);
  if (!items.length) return `<ul class="rack n1"><li><div class="art">${ART.plain}</div><span class="name">לא צריך שום דבר מיוחד</span></li></ul>`;
  const n = Math.min(items.length, 6);
  return `<ul class="rack n${n} ${n >= 4 && alerts ? 'tight' : ''}">${items.map(itemHtml).join('')}</ul>`;
}
const decor = (ids) => `<ul class="rack n${ids.length}" aria-hidden="true">${ids.map((i) => `<li><div class="art">${ART[i]}</div></li>`).join('')}</ul>`;

const ALERT_ART = { heat: HOT, snow: FLAKE, maybe_snow: FLAKE, wind: WIND, wind_umbrella: WIND };
const alertHtml = (a) => { const [head, more] = alertText(a, state.who.age); return `<p class="alert ${a === 'heat' ? '' : 'snow'}">${ALERT_ART[a]}<span><b>${head}</b>${more}</span></p>`; };
const FEEL_ART = { cold: COLD, normal: '', hot: WARM };
function whoHtml(note) {
  const { age } = state.who;
  return `<div class="who"><div class="seg" role="group" aria-label="למי?">${Object.keys(AGES).map((a) => `<button id="a-${a}" data-age="${a}" aria-pressed="${a === age}">${FACE[a]}<span>${AGE[a]}${a === 'baby' ? '<small>עד שנה</small>' : ''}</span></button>`).join('')}</div>
  <div><p class="ask" id="fq">${feelAsk(age)}</p><div class="seg soft" role="group" aria-labelledby="fq">${Object.keys(FEELS).map((f) => `<button id="f-${f}" data-feel="${f}" aria-pressed="${f === feel()}">${FEEL_ART[f]}${FEEL[f]}</button>`).join('')}</div>${note ? `<p class="why">${note}</p>` : ''}</div></div>`;
}

const AMOUNT_ART = { drops: 'drops', light: 'weak', medium: 'mid', heavy: 'heavy' };
function rainDrawing({ certainty, amount }, night) {
  if (certainty === 'snow') return rainArt('snow');
  if (certainty === 'maybe_snow') return rainArt('msnow');
  const dry = certainty === 'no' || certainty === 'probably_no';
  if (dry && night.level !== 'no') return night.snow ? rainArt(night.level === 'yes' ? 'snow' : 'msnow') : rainArt(night.level === 'yes' ? 'night' : 'maybe', AMOUNT_ART[night.amount]);
  if (dry) return rainArt(certainty === 'no' ? 'no' : 'pno');
  return rainArt(certainty === 'maybe' ? 'maybe' : 'yes', AMOUNT_ART[amount]);
}
const thermoLevel = (k) => ({ much_colder: -2, bit_colder: -1, bit_warmer: 1, much_warmer: 2, flip_cold_morning: 'f', flip_warm_morning: 'f' }[k] ?? 0);

function tableHtml(r) {
  const row = (name, unit, cells) => `<tr><th scope="row">${name}${unit ? `<small>${unit}</small>` : ''}</th>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
  const P = r.parts;
  return `<table aria-labelledby="tt"><thead><tr><td></td>${P.map((p) => `<th scope="col">${PART[p.part]}</th>`).join('')}</tr></thead><tbody>
  ${row('מרגיש כמו', 'מעלות', P.map((p) => num(p.feels, '°')))}
  ${row('סיכוי לגשם', '', P.map((p) => num(p.rainProb, '%')))}
  ${row('כמות', 'מ"מ', P.map((p) => num(p.rainMm)))}
  ${row('משבי רוח', 'קמ"ש', P.map((p) => num(p.gust)))}
  ${row('קרינת שמש', 'UV', P.map((p) => num(p.uv)))}
  </tbody></table><p>הכי חם: ${num(r.hottest, '°')}</p>`;
}

function rainHtml(r, title, h = 'h2') {
  const at = rainHoursText(r.rain, r.night);
  return `<section class="rain">${rainDrawing(r.rain, r.night)}<div><${h}>${title}</${h}><p>${rainText(r.rain, r.night)}</p>${at ? `<p class="at">${at}</p>` : ''}</div></section>`;
}
/** טווח המעלות, במסך הראשי */
const spanHtml = ({ min, max }) => (min === max ? num(min, '°') : `${num(min, '°')} עד ${num(max, '°')}`);
function degreesHtml({ degrees: { temp, feels } }, when = '') {
  if (!temp && !feels) return '';
  return `<p class="deg">${when ? `<span>${when}:</span>` : ''}${temp ? `<b>${spanHtml(temp)}</b>` : ''}${feels ? `<span>מרגיש כמו ${spanHtml(feels)}</span>` : ''}</p>`;
}
/** היום מוצגות המעלות מעכשיו והלאה, ומתחתן היום כולו, כמו בתחזיות אחרות */
function todayDegrees(r, now, tillMidnight) {
  const all = wholeDay(state.data.days[now.date]), t = r.degrees.temp;
  return degreesHtml(r, nowSpan(now.hour, tillMidnight)) + (all && !(t && t.min === all.min && t.max === all.max) ? `<p class="whole">כל היום: ${spanHtml(all)}</p>` : '');
}
const tipHtml = (t) => (t ? `<p class="tip">${t}</p>` : '');
function nextHtml({ date, result: r, tip }) {
  const c = r.comparisons[0];
  return `<section class="next" aria-labelledby="nt"><h2 id="nt">ומחר, ${weekday(date)}</h2>${degreesHtml(r)}
  ${r.alerts.map(alertHtml).join('')}${rackHtml(r.items, true)}${tipHtml(tip)}
  <div class="facts">${rainHtml(r, 'יהיה גשם?', 'h3')}<p class="cmp">${thermo(thermoLevel(c.kind))}<span>${compareText(c, dayWords('today'))}</span></p></div>
  <button class="advbtn" id="nx">עוד על מחר</button></section>`;
}

const spoken = (i, age) => [i.level === 'maybe' ? 'אולי' : '', itemName(i, age), itemParts(i)].filter(Boolean).join(' ');
const mini = (i) => `<span class="mini ${i.level === 'maybe' ? 'q' : ''}" aria-hidden="true">${i.id === 'umbrella' && state.who.age !== 'baby' ? ART.umb : itemArt(i)}</span>`;
/** היום והימים הבאים. לחיצה על שורה פותחת את היום */
function aheadHtml({ week, now, date: shown }) {
  const { age } = state.who, seen = new Map();
  const row = ({ date, result: r }, n) => {
    const name = n === 0 ? 'היום' : n === 1 ? 'מחר' : weekday(date).replace('יום ', ''), small = `<small>${dateFmt(date, { day: 'numeric', month: 'numeric' })}</small>`;
    if (r.status !== 'ok') return `<tr><th scope="row">${name}${small}</th><td colspan="3">אין נתונים</td></tr>`;
    const items = itemsFor(r.items, age);
    for (const i of items) { const k = i.id + (i.level === 'maybe' ? '?' : ''); if (!seen.has(k)) seen.set(k, `<li>${mini(i)}${i.level === 'maybe' ? 'אולי ' : ''}${itemName({ ...i, small: false }, age)}</li>`); }
    const warn = r.alerts.find((a) => a === 'heat' || a.startsWith('wind')), t = r.degrees.temp ?? r.degrees.feels;
    return `<tr data-day="${date}" ${date === shown ? 'class="now"' : ''}><th scope="row"><button id="w-${date}" ${date === shown ? 'aria-current="true"' : ''}>${name}${small}</button>${warn ? `<small class="warn">${alertText(warn, age)[0]}</small>` : ''}</th><td class="t">${t ? spanHtml(t) : '–'}${n === 0 && now.hour >= 7 ? '<small>מעכשיו</small>' : ''}</td><td class="r">${rainDrawing(r.rain, r.night)}<span>${shortRain(r.rain, r.night)}</span></td><td><div class="minis">${items.map((i) => `<span class="wear" aria-hidden="true">${mini(i)}${(i.parts ?? []).map((p) => `<small>${PART[p]}</small>`).join('')}</span>`).join('')}${items.length ? `<span class="sr">${items.map((i) => spoken(i, age)).join(', ')}</span>` : 'בלי תוספות'}</div></td></tr>`;
  };
  const rows = week.map(row).join('');
  return `<section class="adv ahead" aria-labelledby="ah"><h2 id="ah" tabindex="-1">הימים הבאים</h2><p>לחיצה על יום מציגה מה ללבוש בו.</p>
  <table aria-labelledby="ah"><thead><tr><th scope="col">יום</th><th scope="col">מעלות</th><th scope="col">גשם</th><th scope="col">מה ללבוש</th></tr></thead><tbody>${rows}</tbody></table>
  ${seen.size ? `<ul class="key" aria-label="מה הציורים אומרים">${[...seen.values()].join('')}</ul>` : ''}
  <p class="fine">בימים הרחוקים התחזית עוד יכולה להשתנות.</p></section>`;
}

/** שבעת הימים שעברו, כל אחד לעומת היום. תמיד ימים שלמים, גם כשמוצג "מחר". */
function weekHtml(today) {
  const { days } = state.data;
  const row = (date, isToday) => {
    const d = pastDay(days[date], days[today], th);
    const name = isToday ? 'היום כולו' : weekday(date).replace('יום ', '');
    return `<tr${isToday ? ' class="now"' : ''}><th scope="row">${name}<small>${dateFmt(date, { day: 'numeric', month: 'numeric' })}</small></th>${[0, 1, 2].map((i) => `<td>${num(d ? d.feels[i] : null, '°')}</td>`).join('')}<td>${pastRain(d)}</td><td>${isToday ? '' : pastDelta(d)}</td></tr>`;
  };
  return `<table class="week" aria-labelledby="wt"><thead><tr><th scope="col">יום</th>${PARTS.map((p) => `<th scope="col">${PART[p.id]}</th>`).join('')}<th scope="col">גשם</th><th scope="col">לעומת היום</th></tr></thead><tbody>
  ${row(today, true)}${[1, 2, 3, 4, 5, 6, 7].map((n) => row(addDays(today, -n), false)).join('')}</tbody></table>
  <p class="fine">המעלות הן "מרגיש כמו". הגשם וההשוואה הם לפי היום כולו, מ-7:00 עד 21:00. גשם בלילה לא נספר.</p>`;
}

function render(focus = false) {
  const v = view(), r = v.result;
  if (r.status !== 'ok') return problem();
  if (state.shownDate && state.shownDate !== v.date) Object.assign(state, { compareId: null, pickOpen: false });
  state.shownDate = v.date;
  state.lastToday = v.now.date;
  state.lastHour = v.now.hour;
  const active = document.activeElement?.id;
  const p = state.place, name = p.mine ? 'המיקום שלי' : esc(p.name), dayName = { today: 'היום', tomorrow: 'מחר' }[v.id] ?? weekday(v.date), later = v.id === 'later';
  const cmp = r.comparisons.find((c) => c.id === state.compareId) ?? r.comparisons[0];
  const words = dayWords;
  const updated = new Date(state.data.at).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const device = localTime(Date.now(), Intl.DateTimeFormat().resolvedOptions().timeZone);
  const age = state.who.age, items = itemsFor(r.items, age);
  const notes = noteTexts(r, age), rain = rainText(r.rain, r.night);

  app.innerHTML = `
  <div class="top"><button class="place" id="pl" aria-label="${name}, החלפת מקום">${PIN}<span>${name}</span></button><p class="hello">${greeting(device.hour)}</p></div>
  <div class="days" role="group" aria-label="איזה יום?"><button id="d-today" aria-pressed="${v.id === 'today'}">היום</button><button id="d-tomorrow" aria-pressed="${v.id === 'tomorrow'}">מחר</button><button id="d-more" aria-pressed="${later}">${later ? weekday(v.date).replace('יום ', '') : 'עוד ימים'}${DOWN}</button></div>
  <h1 tabindex="-1">${dayName}${later ? '' : `, ${weekday(v.date)}`} <small>${dateFmt(v.date, { day: 'numeric', month: 'long' })}</small></h1>
  ${v.id === 'today' ? todayDegrees(r, v.now, v.tillMidnight) : degreesHtml(r)}
  ${whoHtml(v.note)}
  ${state.stale ? `<p class="strip">${NONET}${state.stale} עודכן ב-${updated}</p>` : ''}
  ${v.now.date !== device.date ? `<p class="strip">שם עכשיו ${weekday(v.now.date)}</p>` : ''}
  ${r.alerts.map(alertHtml).join('')}
  ${rackHtml(r.items, r.alerts.length)}${tipHtml(v.tip)}
  <div class="facts">${rainHtml(r, v.id !== 'today' ? 'יהיה גשם?' : r.rain.hours?.from ? 'יהיה גשם היום?' : 'יש גשם?')}
  <div><button class="cmp" id="cb" aria-expanded="${state.pickOpen}" aria-controls="pk">${thermo(thermoLevel(cmp.kind))}<span>${compareText(cmp, words(cmp.id))}</span>${DOWN}</button>
  <div class="pick" id="pk" role="group" aria-label="להשוות ליום אחר" ${state.pickOpen ? '' : 'hidden'}>${r.comparisons.map((c) => `<button id="c-${c.id}" data-c="${c.id}" aria-pressed="${c === cmp}">${words(c.id).button}</button>`).join('')}</div></div></div>
  ${v.next ? nextHtml(v.next) : ''}
  ${aheadHtml(v)}
  <button class="advbtn" id="wb" aria-expanded="${state.weekOpen}" aria-controls="wk">השבוע שעבר לעומת היום${DOWN}</button>
  <section class="adv" id="wk" ${state.weekOpen ? '' : 'hidden'}><h2 id="wt">השבוע שעבר לעומת היום</h2>${weekHtml(v.now.date)}</section>
  <button class="advbtn" id="ab" aria-expanded="${state.advanced}" aria-controls="adv">למתקדמים${DOWN}</button>
  <div class="adv" id="adv" ${state.advanced ? '' : 'hidden'}>
    ${notes.length ? `<section><h2>כדאי לדעת</h2><ul>${notes.map((n) => `<li>${n}</li>`).join('')}</ul></section>` : ''}
    <section><h2 id="tt">${v.id === 'today' ? `מעכשיו ועד ${v.tillMidnight ? 'חצות' : '21:00'}` : 'לפי שעות היום'}</h2>${tableHtml(r)}</section>
    <section><h2>השוואה</h2><p>${compareDetail(cmp, words(cmp.id))}</p></section>
    <section class="fine"><p>בוקר: מ-7:00 עד 10:00. צהריים: עד 17:00. ערב: עד 21:00.${v.tillMidnight ? ' לילה: עד חצות.' : ''}${v.id === 'today' ? ' להיום מחשבים רק את השעות שנשארו.' : ''}</p><p>נתוני הימים שעברו הם הערכה של מודל מזג אוויר.</p><p>עודכן ב-${updated}.</p></section>
  </div>
  <p class="credit"><a href="https://open-meteo.com/" dir="ltr" lang="en">Weather data by Open-Meteo.com</a></p>`;

  $('#pl').onclick = () => openDialog();
  for (const id of ['today', 'tomorrow']) {
    $(`#d-${id}`).onclick = () => {
      if (id === v.id) return;
      Object.assign(state, { chosenDay: id, compareId: null, pickOpen: false });
      render();
    };
  }
  const toAhead = () => { const h = $('#ah'); h.focus({ preventScroll: true }); h.scrollIntoView({ block: 'start' }); };
  $('#d-more').onclick = toAhead;
  app.querySelectorAll('[data-day]').forEach((row) => {
    row.onclick = () => { Object.assign(state, { chosenDay: row.dataset.day, compareId: null, pickOpen: false }); render(true); scrollTo(0, 0); };
  });
  const setWho = (change) => { change(state.who); save('who', state.who); render(); };
  app.querySelectorAll('[data-age]').forEach((b) => { b.onclick = () => setWho((w) => { w.age = b.dataset.age; }); });
  app.querySelectorAll('[data-feel]').forEach((b) => { b.onclick = () => setWho((w) => { w.feels[w.age] = b.dataset.feel; }); });
  if (v.next) $('#nx').onclick = () => { Object.assign(state, { chosenDay: 'tomorrow', compareId: null, pickOpen: false }); render(true); scrollTo(0, 0); };
  $('#wb').onclick = () => { state.weekOpen = !state.weekOpen; render(); };
  $('#cb').onclick = () => { state.pickOpen = !state.pickOpen; render(); };
  app.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => { state.compareId = b.dataset.c; render(); say(compareText(r.comparisons.find((c) => c.id === state.compareId), words(state.compareId))); }; });
  $('#ab').onclick = () => { state.advanced = !state.advanced; save('adv', state.advanced); render(); };

  if (focus) app.querySelector('h1').focus();
  else if (active) document.getElementById(active)?.focus();
  const aloud = `${dayName}, ${AGE[age]}: ${items.length ? items.map((i) => spoken(i, age)).join(', ') : 'לא צריך שום דבר מיוחד'}. גשם: ${[rain, rainHoursText(r.rain, r.night)].filter(Boolean).join(', ')}.${v.tip ? ` ${v.tip}` : ''}${v.note ? ` ${v.note}` : ''}`;
  if (aloud !== render.last) { render.last = aloud; app.classList.remove('still'); say(aloud); } else app.classList.add('still');
}

function screen(html, wire) {
  state.shownDate = null;
  render.last = null;
  app.classList.remove('still');
  app.innerHTML = `<div class="msg">${html}</div>`;
  for (const [sel, fn] of Object.entries(wire)) $(sel).onclick = fn;
}
function welcome() {
  screen(`${decor(['coat', 'umb', 'sweater'])}<h1 tabindex="-1">מה ללבוש מחר?</h1><p>בוחרים מקום ורואים מה להכין.</p><button class="btn" id="me">${PIN}המיקום שלי</button><button class="btn sec" id="go">חיפוש מקום</button>`,
    { '#me': useMine, '#go': () => openDialog() });
}
function loadingScreen() {
  screen(`<div class="ghost">${decor(['coat', 'sweater', 'umb'])}</div><h1 tabindex="-1">רגע, בודקים</h1>`, {});
  say('רגע, בודקים');
}
function problem() {
  const [h, t] = navigator.onLine ? ['אין לנו תשובה כרגע', 'כדאי לנסות שוב בעוד כמה דקות.'] : ['אין חיבור לאינטרנט', 'כשהחיבור יחזור, אפשר לנסות שוב.'];
  screen(`<h1 tabindex="-1">${h}</h1><p>${t}</p><button class="btn" id="re">לנסות שוב</button><button class="btn sec" id="go">מקום אחר</button>`,
    { '#re': () => refresh(), '#go': () => openDialog() });
  say(`${h}. ${t}`);
}

// ---------- בחירת מקום ----------
let searchCtl = null, searchTimer = 0;
function listPlaces(title, places) {
  const res = $('#res');
  res.innerHTML = `<h3>${title}</h3><ul class="list">${places.map((p, i) => `<li><button data-i="${i}">${esc(p.name)}${p.area ? `<small>${esc(p.area)}</small>` : ''}</button></li>`).join('')}</ul>`;
  res.querySelectorAll('button').forEach((b) => { b.onclick = () => choose(places[b.dataset.i]); });
}
function saidInstead(text) {
  listPlaces('אפשר לבחור מכאן', SUGGESTED);
  const p = document.createElement('p');
  p.className = 'said'; p.textContent = text;
  $('#res').prepend(p);
  say(text);
}
function onQuery(wait = 300) {
  clearTimeout(searchTimer); searchCtl?.abort();
  const q = cleanQuery(box.value);
  if (q.length < 2) {
    const recent = load('recent') ?? [];
    return recent.length ? listPlaces('המקומות שלי', recent) : listPlaces('אפשר לבחור מכאן', SUGGESTED);
  }
  searchTimer = setTimeout(async () => {
    const ctl = (searchCtl = new AbortController());
    const timer = setTimeout(() => ctl.abort('timeout'), TIMEOUT);
    try {
      const found = await searchPlaces(q, ctl.signal);
      if (ctl !== searchCtl || ctl.signal.aborted) return;
      if (found.length) { listPlaces('תוצאות', found); say(`נמצאו ${found.length} מקומות`); } else saidInstead(`לא מצאנו את "${q}". אפשר לנסות עיר קרובה.`);
    } catch {
      if (ctl === searchCtl && (!ctl.signal.aborted || ctl.signal.reason === 'timeout')) saidInstead('החיפוש לא עובד כרגע.');
    } finally { clearTimeout(timer); }
  }, wait);
}
function openDialog({ denied = false } = {}) {
  $('#denied').hidden = !denied;
  $('#mine').hidden = denied;
  $('#wipe').hidden = !state.place && !(load('recent') ?? []).length;
  box.value = '';
  onQuery();
  if (!dlg.open) dlg.showModal();
  box.focus();
}
$('#mine').innerHTML = `${PIN}המיקום שלי`;
$('#mine').onclick = useMine;
$('#dx').onclick = () => dlg.close();
box.oninput = () => onQuery();
box.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) onQuery(0); };
dlg.onclose = () => { clearTimeout(searchTimer); searchCtl?.abort(); };
$('#wipe').onclick = () => {
  wipe(); seq++; pending?.abort();
  Object.assign(state, { who: readWho(null), place: null, data: null, chosenDay: null, compareId: null, pickOpen: false, weekOpen: false, advanced: false, stale: '' });
  dlg.close(); welcome(); say('הכול נמחק'); app.querySelector('h1').focus();
};

// ---------- התחלה וחזרה לדף ----------
async function updateMine() {
  if (!state.place?.mine || !(await locationAllowed())) return;
  const before = state.place, my = seq;
  try {
    const now = await locate();
    if (state.place === before && my === seq && !samePlace(now, before) && !dlg.open) { state.place = now; save('place', now); refresh({ quiet: !!state.shownDate, fallback: before }); }
  } catch { /* נשארים במקום האחרון */ }
}

function wake() {
  if (document.visibilityState !== 'visible' || !state.place || !state.shownDate) return;
  // יום חדש: חוזרים לברירת המחדל לפי השעה
  const today = localTime(Date.now(), state.data.timeZone).date;
  if (today !== state.lastToday) state.chosenDay = null;
  open();
}
document.addEventListener('visibilitychange', wake);
// הדף נשאר פתוח: כשמתחלפת השעה מציגים רק את מה שנשאר
setInterval(() => { if (state.shownDate && localTime(Date.now(), state.data.timeZone).hour !== state.lastHour) wake(); }, MINUTE);

window.addEventListener('online', () => { if (state.place && (state.stale || $('#re'))) refresh({ quiet: !!state.stale }); });

if (state.place) {
  open();
  updateMine();
} else welcome();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js?v=5').catch(() => {});
