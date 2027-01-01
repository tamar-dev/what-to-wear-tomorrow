import test from 'node:test';
import assert from 'node:assert/strict';
import { recommend, pastDay, soften, wholeDay, round } from '../engine.js';
import { thresholds as th, forPerson, AGES, FEELS } from '../thresholds.js';
import { alertText, tipText, itemsFor, itemName, itemParts, rainText, noteTexts, compareText, compareDetail, dayWords, pastRain, pastDelta, rainHoursText, greeting, shortRain, nowSpan, feelAsk, feelNote } from '../text.js';
import { day } from './helpers.js';

const run = (d, more = {}) => recommend({ hours: day(d), ...more }, th);
const items = (r) => r.items.map((i) => [i.level === 'maybe' ? 'אולי' : '', itemName(i), itemParts(i)].filter(Boolean).join(' ')).join('; ');

// דוגמאות 5.8 ו-5.4א באפיון
const SPEC = [
  ['1 קר וגשום', { T: [8.2, 12.6, 9.4], X: 15, P: 80, R: [1, 4, 2], UV: 2, G: 20 }, [], 'מעיל; מטריה', 'כן, גשם בינוני', 'all_day'],
  ['2 גבולות עיגול', { T: [11.5, 19.5, 15], X: 21, P: 10, UV: 4, G: 20 }, [], 'סוודר לבוקר ולערב', 'כנראה לא', null],
  ['3 קר ורוח', { T: [11.4, 17, 12], X: 19, UV: 2, G: 55 }, ['wind'], 'מעיל', 'לא', null],
  ['4 סערה', { T: [6, 9, 4.4], X: 12, P: 70, R: [0, 1.5, 3], UV: 2, G: 60 }, ['wind_umbrella'], 'מעיל; מטריה; כובע וכפפות לערב', 'כנראה כן, גשם בינוני', 'evening'],
  ['5 בדיוק בסף', { T: [22, 27, 23], X: 28, P: 50, R: [0, 0.3, 0], UV: 7, G: 20 }, [], 'מטריה', 'כנראה כן, גשם חלש', 'noon'],
  ['6 מתחת לסף', { T: [21, 26, 20], X: 27, P: 49, R: [0, 0.6, 0], UV: 5, G: 20 }, [], 'אולי מטריה קטנה', 'אולי, גשם חלש', 'noon'],
  ['7 חמסין', { T: [17, 33, 24], X: 37, UV: 8, G: 20 }, ['heat'], 'סוודר לבוקר; כובע ומים', 'לא', null],
  ['8 ערב קריר', { T: [20, 23, 16], X: 24, P: 5, UV: 5, G: 20 }, [], 'סוודר לערב', 'לא', null],
  ['9 שלג', { T: [-2, 1, -1], X: 3, P: 90, R: [2, 3, 2], S: 4, UV: 2, G: 20 }, ['snow'], 'נעליים אטומות; מעיל; מטריה; כובע וכפפות', 'כן, צפוי שלג', 'all_day'],
  ['10 נעים', { T: [20, 24, 20], X: 25, P: 29, R: [0, 0.9, 0], UV: 5, G: 20 }, [], '', 'כנראה לא. ואם יירד, גשם חלש', null],
  ['גשם רק בלילה', { T: [20, 23, 16], X: 24, P: 5, Pn: 70, Rn: 4 }, [], 'סוודר לערב', 'ביום לא. בלילה כן, גשם בינוני', null],
  ['הרבה גשם לא בטוח', { T: [20, 23, 21], X: 24, P: 49, R: [5, 5, 5] }, [], 'אולי מטריה', 'אולי, הרבה גשם', 'all_day'],
  ['שלג עם הרבה גשם', { T: [1, 3, 2], X: 5, P: 90, R: [5, 5, 5], S: 0.5 }, ['snow'], 'נעליים אטומות; מעיל; מטריה; כובע וכפפות', 'כן, צפוי שלג, וגם הרבה גשם', 'all_day'],
  ['קר רק בערב', { T: [14, 18, 4], X: 20 }, [], 'סוודר; מעיל לערב; כובע וכפפות לערב', 'לא', null],
];
for (const [name, d, alerts, want, rain, when] of SPEC) {
  test(`אפיון: ${name}`, () => {
    const r = run(d);
    assert.deepEqual(r.alerts, alerts);
    assert.equal(items(r), want);
    assert.equal(rainText(r.rain, r.night), rain);
    assert.equal(r.rain.when, when);
  });
}

test('תשובת הגשם לעולם לא סותרת את המטריה', () => {
  for (const P of [null, ...Array(101).keys()]) for (let mm = 0; mm <= 15; mm += 0.1) {
    const r = run({ P, R: [mm, 0, 0] }), u = r.items.find((i) => i.id === 'umbrella')?.level ?? 'no', c = r.rain.certainty;
    assert.ok({ yes: ['yes', 'probably_yes'], maybe: ['maybe'], no: ['no', 'probably_no'] }[u].includes(c), `P=${P} R=${mm}: ${u}/${c}`);
    if (P === null) assert.ok(!['yes', 'no'].includes(c));
  }
});

test('גשם חזק בשעה אחת הוא "הרבה"', () => assert.equal(run({ P: 90, R: [0, 5, 0], oneHour: true }).rain.amount, 'heavy'));
test('שלג לא ודאי', () => {
  const r = run({ T: [1, 2, 1], P: 20, R: [0.5, 0, 0], S: 0.5 });
  assert.equal(rainText(r.rain, r.night), 'ייתכן שלג');
  assert.deepEqual(r.alerts, ['maybe_snow']);
});
test('עיגול שליליים', () => { assert.equal(round(-0.5), -1); assert.equal(round(11.5), 12); assert.ok(Object.is(round(-0.2), 0)); });

test('נתונים חסרים', () => {
  const a = day(); a[8].feels = null; assert.equal(recommend({ hours: a }, th).status, 'ok');
  a[9].feels = null; assert.equal(recommend({ hours: a }, th).status, 'no_data');
  const b = day(); b[12].rain = null; assert.equal(recommend({ hours: b }, th).status, 'no_data');
  const c = day(); c[12].pop = null; assert.equal(recommend({ hours: c }, th).rain.certainty, 'probably_no');
  const n = day(); n[22].rain = null; assert.equal(recommend({ hours: n }, th).rain.certainty, 'probably_no');
  assert.equal(recommend({ hours: undefined }, th).status, 'no_data');
});

test('"היום" מתחשב רק בשעות שנשארו', () => {
  const r = run({ T: [8, 22, 16], P: 80, R: [5, 0, 0] }, { fromHour: 13 });
  assert.deepEqual(r.parts.map((p) => p.part), ['noon', 'evening']);
  assert.equal(items(r).includes('מעיל'), false);
  assert.equal(r.rain.amount, 'drops');
  assert.equal(recommend({ hours: day(), fromHour: 20 }, th).status, 'ok');
  assert.equal(recommend({ hours: day(), fromHour: 21 }, th).status, 'no_data');
});

test('שינוי סף אינו דורש שינוי בלוגיקה', () => assert.equal(items(recommend({ hours: day({ T: [13, 22, 22] }) }, { ...th, coat_below: 14 })), 'מעיל לבוקר'));

const cmp = (a, b) => run(a, { compareTo: [{ id: 'today', hours: b && day(b) }] }).comparisons[0];
const W = dayWords('today');
test('השוואה', () => {
  const c = cmp({ T: [11, 11, 11], P: 80, R: [1, 0, 0] }, { T: [16.4, 16.4, 16.4] });
  assert.equal(c.delta, -5);
  assert.equal(compareText(c, W), 'הרבה יותר קר מהיום');
  assert.equal(compareDetail(c, W), 'הרבה יותר קר מהיום, וצפוי גשם. בערך 5 מעלות פחות.');
  assert.equal(compareText(cmp({ T: [15, 15, 15] }, { T: [13.6, 13.6, 13.6] }), W), 'בערך כמו היום');
  assert.equal(cmp({ T: [10, 25, 18] }, { T: [14, 21, 18] }).kind, 'flip_cold_morning');
  assert.equal(cmp({}, null).kind, 'none');
  assert.equal(cmp({ P: 0 }, { R: [2, 0, 0] }).rain, 'dropped');
  assert.equal(cmp({ P: 20, R: [0.9, 0, 0] }, { R: [2, 0, 0] }).rain, null); // לא "ובלי גשם" כשאולי יירד
  assert.equal(cmp({ Pn: 80, Rn: 2 }, { R: [2, 0, 0] }).rain, null);
});
test('הערות', () => assert.deepEqual(noteTexts(run(SPEC[6][1])), ['כדאי בגד קל מתחת.']));
test('טבלת השבוע: כל יום לעומת היום', () => {
  const p = (a, b) => pastDay(a && day(a), day(b), th);
  const warm = p({ T: [15, 20, 17] }, { T: [11, 16, 13] });
  assert.deepEqual(warm.feels, [15, 20, 17]);
  assert.equal(pastDelta(warm), '4° יותר חם'); assert.equal(pastRain(warm), 'לא');
  const cold = p({ T: [8, 12, 9], R: [1, 2, 0] }, { T: [11, 15, 12] });
  assert.equal(pastDelta(cold), '3° יותר קר'); assert.equal(pastRain(cold), 'בינוני');
  assert.equal(pastDelta(p({ T: [12, 16, 13] }, { T: [11, 16, 13] })), 'דומה');
  assert.equal(p(null, {}), null); assert.equal(pastDelta(null), 'אין נתונים'); assert.equal(pastRain(null), '–');
});

test('שעה משוערת לגשם', () => {
  const at = (rain, { pop = 80, fromHour = 0 } = {}) => {
    const d = day(); for (const [h, mm] of Object.entries(rain)) Object.assign(d[h], { rain: mm, pop });
    const r = recommend({ hours: d, fromHour }, th); return rainHoursText(r.rain, r.night);
  };
  assert.equal(at({ 14: 1 }), 'בערך ב-14:00');
  assert.equal(at({ 14: 1, 15: 2, 17: 1 }), 'בערך בין 14:00 ל-18:00');
  assert.equal(at({ 19: 1, 20: 1 }), 'בערך בין 19:00 ל-21:00');
  assert.equal(at({ 13: 1, 14: 1 }, { fromHour: 13 }), 'עד 15:00 בערך');
  assert.equal(at({ 8: 1, 18: 1 }), ''); // שני גשמים נפרדים: אין שעה אחת
  assert.equal(at({ 8: 0.2, 14: 3 }), 'בערך ב-14:00');
  assert.equal(at(Object.fromEntries([...Array(14)].map((_, i) => [i + 7, 1]))), '');
  assert.equal(at({ 22: 1 }), 'בערך ב-22:00'); // רק בלילה
  assert.equal(at({ 9: 2 }, { fromHour: 12 }), ''); // כבר עבר
  assert.equal(at({ 19: 1, 20: 1, 21: 1 }), 'החל מ-19:00 בערך'); // נמשך ללילה
  assert.equal(at({ 21: 1, 22: 1 }, { fromHour: 10 }), 'בערך בין 21:00 ל-23:00'); // עוד לא התחיל
  assert.equal(at({ 7: 1, 8: 1 }), 'בערך בין 7:00 ל-9:00');
  assert.equal(at({ 6: 1, 7: 1, 8: 1 }), 'עד 9:00 בערך');
  assert.equal(at({}), '');
});
test('ברכה לפי השעה', () => assert.deepEqual([4, 5, 11, 12, 16, 17, 20, 21].map(greeting), ['לילה טוב', 'בוקר טוב', 'בוקר טוב', 'צהריים טובים', 'צהריים טובים', 'ערב טוב', 'ערב טוב', 'לילה טוב']));

test('גשם לפני 7:00 הוא "לפנות בוקר"', () => {
  const d = day(); for (const h of [1, 2]) Object.assign(d[h], { rain: 1, pop: 80 });
  const r = recommend({ hours: d }, th);
  assert.equal(rainText(r.rain, r.night), 'ביום לא. לפנות בוקר כן, גשם בינוני');
  assert.equal(rainHoursText(r.rain, r.night), 'בערך בין 1:00 ל-3:00');
});
test('בערב היום נמשך עד חצות', () => {
  const d = day({ T: [22, 22, 22] }); for (const h of [22, 23]) Object.assign(d[h], { rain: 1, pop: 80 });
  const at = (fromHour) => recommend({ hours: d, fromHour, endHour: 24, compareTo: [{ id: 'yesterday', hours: day() }] }, th);
  const eve = at(18);
  assert.deepEqual(eve.parts.map((p) => p.part), ['evening', 'night']);
  assert.equal(items(eve), 'מעיל ללילה; מטריה');
  assert.equal(rainText(eve.rain, eve.night), 'כן, גשם בינוני');
  assert.equal(rainHoursText(eve.rain, eve.night), 'החל מ-22:00 בערך');
  for (const h of [21, 22, 23]) { const r = at(h); assert.equal(r.status, 'ok'); assert.deepEqual(r.parts.map((p) => p.part), ['night']); assert.equal(r.comparisons[0].kind, 'same'); }
  assert.equal(items(recommend({ hours: day({ X: 33 }).map((s) => ({ ...s, temp: 33, feels: 33 })), fromHour: 22, endHour: 24 }, th)), ''); // בלי כובע שמש בלילה
});

const who = (age, feel, d) => recommend({ hours: day(d) }, forPerson({ age, feel }));
const wear = (age, feel, d) => itemsFor(who(age, feel, d).items, age).map((i) => itemName(i, age)).join('; ');
test('מבוגר רגיל מקבל בדיוק את ההמלצה הבסיסית', () => assert.deepEqual(forPerson({ age: 'adult', feel: 'normal' }), { ...th }));
test('אותו יום, לבוש שונה לכל אדם', () => {
  const at = (t) => ({ T: [t, t, t] });
  assert.deepEqual(['baby', 'child', 'adult'].map((a) => wear(a, 'normal', at(13))), ['מעיל', 'מעיל', 'סוודר']);
  assert.deepEqual(['baby', 'child', 'adult'].map((a) => wear(a, 'normal', at(21))), ['סוודר', '', '']);
  assert.deepEqual(['cold', 'normal', 'hot'].map((f) => wear('adult', f, at(18))), ['סוודר', 'סוודר', '']);
  assert.deepEqual(['cold', 'normal', 'hot'].map((f) => wear('adult', f, at(10))), ['מעיל', 'מעיל', 'סוודר']);
  for (const a of Object.keys(AGES)) assert.equal(wear(a, 'cold', at(24)), '');
});
test('גיל וקר/חם לעולם לא משנים את תשובת הגשם', () => {
  for (const [, d] of SPEC) for (const a of Object.keys(AGES)) for (const f of Object.keys(FEELS)) assert.deepEqual(who(a, f, d).rain, run(d).rain);
});
test('"חם יותר" לא מבטל אזהרת חום, ו"קר יותר" לא מבטל כובע שמש', () => {
  assert.deepEqual(who('adult', 'hot', SPEC[6][1]).alerts, ['heat']);
  assert.equal(wear('baby', 'cold', { T: [22, 22, 22], UV: 7 }), 'סוודר; כובע וצל');
});
test('ככל שקר יותר לאדם, הלבוש לא נעשה קל יותר', () => {
  const warmth = (r) => r.items.reduce((m, i) => Math.max(m, { sweater: 1, coat: 2 }[i.id] ?? 0), 0);
  for (const a of Object.keys(AGES)) for (let t = -5; t < 40; t++) {
    const [c, n, h] = ['cold', 'normal', 'hot'].map((f) => warmth(who(a, f, { T: [t, t, t] })));
    assert.ok(c >= n && n >= h, `${a} ${t}`);
  }
});
test('תינוק: עגלה במקום מטריה, בלי נעליים ובלי מים', () => {
  assert.equal(wear('baby', 'normal', SPEC[8][1]), 'מעיל; כיסוי לעגלה; כובע וכפפות');
  assert.equal(alertText('heat', 'baby')[1], 'להישאר בצל ולהאכיל לעתים קרובות');
  assert.equal(alertText('heat', 'adult')[1], 'להישאר בצל ולשתות הרבה');
  assert.ok(noteTexts(who('baby', 'normal', { T: [8, 8, 8] }), 'baby').some((n) => n.startsWith('ברכב')));
});
test('תינוק שקר לו יותר לא מקבל מעיל בנעים', () => {
  assert.equal(wear('baby', 'cold', { T: [18, 18, 18] }), 'סוודר');
  assert.equal(wear('baby', 'cold', { T: [15, 15, 15] }), 'מעיל');
});
test('משפט אחד מתחת לבגדים', () => {
  const tip = (age, feel, d) => tipText(who(age, feel, d), { age });
  assert.equal(tip('baby', 'normal', { T: [8, 8, 8] }), 'ברכב: בלי מעיל מתחת לחגורה.');
  assert.equal(tip('baby', 'normal', { T: [33, 33, 33], P: 80, R: [1, 1, 1] }), 'הכיסוי רק בזמן הגשם, ומשאירים פתח לאוויר.');
  assert.equal(tip('baby', 'hot', { T: [27, 27, 27] }), 'לא מכסים את העגלה בשמיכה.');
  assert.equal(tip('adult', 'normal', { T: [8, 8, 8] }), '');
});
test('המעלות במסך הראשי', () => {
  assert.deepEqual(run({ T: [8, 14, 10] }).degrees, { temp: { min: 8, max: 14 }, feels: null });
  const windy = day({ T: [8, 14, 10] }).map((s) => ({ ...s, temp: s.feels + 3 }));
  assert.deepEqual(recommend({ hours: windy }, th).degrees, { temp: { min: 11, max: 17 }, feels: { min: 8, max: 14 } });
  assert.deepEqual(recommend({ hours: windy, fromHour: 17 }, th).degrees.temp, { min: 13, max: 13 }); // רק מה שנשאר
  const gap = day({ T: [8, 14, 10] }); gap[12].temp = null;
  assert.deepEqual(recommend({ hours: gap }, th).degrees, { temp: null, feels: { min: 8, max: 14 } });
});
test('קר או חם יותר מלאחרים: מה הבחירה עשתה', () => {
  assert.equal(feelAsk('baby'), 'קר או חם לתינוק יותר מלאחרים?');
  assert.equal(feelNote('normal', true), '');
  assert.equal(feelNote('cold', false), 'לכן הבגדים כאן חמים יותר מהרגיל.');
  assert.equal(feelNote('hot', false), 'לכן הבגדים כאן קלים יותר מהרגיל.');
  assert.equal(feelNote('hot', true), 'ביום הזה הבחירה לא משנה את הבגדים.');
});
test('טבלת הימים הבאים: גשם במילה או שתיים', () => {
  const short = (d, f = (x) => x) => { const r = f(run(d)); return shortRain(r.rain, r.night); };
  assert.equal(short({}), 'לא');
  assert.equal(short({}, soften), 'כנראה לא');
  assert.equal(short({ P: 90, R: [1, 1, 1] }), 'בינוני');
  assert.equal(short({ P: 60, R: [1, 1, 1] }), 'כנראה בינוני');
  assert.equal(short({ P: 40, R: [0.2, 0.2, 0] }), 'אולי חלש');
  assert.equal(short({ Pn: 90, Rn: 3 }), 'רק בלילה');
  assert.equal(short({ Pn: 90, Rn: 3 }, soften), 'אולי בלילה');
});
test('יום רחוק: אותם בגדים, תשובה פחות בטוחה ובלי שעות', () => {
  const r = run({ P: 90, R: [0, 3, 0], oneHour: true }), s = soften(r);
  assert.deepEqual(s.items, r.items);
  assert.equal(rainText(r.rain, r.night), 'כן, גשם בינוני');
  assert.equal(rainText(s.rain, s.night), 'כנראה כן, גשם בינוני');
  assert.notEqual(rainHoursText(r.rain, r.night), '');
  assert.equal(rainHoursText(s.rain, s.night), '');
  assert.equal(soften(recommend({ hours: [] }, th)).status, recommend({ hours: [] }, th).status);
});
test('המעלות של כל היום, מחצות עד חצות', () => {
  const d = day({ T: [12, 18, 14] }); d[3].temp = 7.6;
  assert.deepEqual(wholeDay(d), { min: 8, max: 18 });
  d[23] = null; assert.deepEqual(wholeDay(d), { min: 8, max: 18 });
  d[22] = null; assert.equal(wholeDay(d), null); assert.equal(wholeDay(undefined), null);
  assert.deepEqual([nowSpan(5), nowSpan(13)], ['מ-7:00 עד חצות', 'מעכשיו עד חצות']);
});
test('היום נמשך עד חצות גם כשפותחים בבוקר', () => {
  const d = day({ T: [22, 22, 22] }); for (const h of [22, 23]) Object.assign(d[h], { rain: 1, pop: 80 });
  const r = recommend({ hours: d, fromHour: 9, endHour: 24, compareTo: [{ id: 'yesterday', hours: day() }] }, th);
  assert.deepEqual(r.parts.map((p) => p.part), ['morning', 'noon', 'evening', 'night']);
  assert.equal(items(r), 'מעיל ללילה; מטריה');
  assert.equal(rainHoursText(r.rain, r.night), 'החל מ-22:00 בערך');
  assert.equal(r.degrees.temp.min, 10);
});
