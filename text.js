// מזהים -> נוסח עברי. אין כאן ספים.
export const PART = { morning: 'בוקר', noon: 'צהריים', evening: 'ערב', night: 'לילה' };
const AMOUNT = { drops: 'כמה טיפות', light: 'גשם חלש', medium: 'גשם בינוני', heavy: 'הרבה גשם' };
const NAME = { coat: 'מעיל', sweater: 'סוודר', sun: 'כובע ומים', warm: 'כובע וכפפות', boots: 'נעליים אטומות' };
// לתינוק: מה שמתאים לעגלה. עד גיל חצי שנה לא מציעים מים, ולכן אין כאן "מים".
const BABY_NAME = { umbrella: 'כיסוי לעגלה', sun: 'כובע וצל' };
const BABY_ALERT = { heat: 'להישאר בצל ולהאכיל לעתים קרובות', wind_umbrella: 'כדאי לחזק את הכיסוי של העגלה' };
export const AGE = { baby: 'תינוק', child: 'ילדים', adult: 'מבוגרים' };
// מתאר את האדם, לא את מזג האוויר. השאלה מעל הכפתורים משלימה את המשמעות
export const FEEL = { cold: 'קר יותר', normal: 'כמו כולם', hot: 'חם יותר' };
export const feelAsk = (age) => `קר או חם ${{ baby: 'לתינוק', child: 'לילדים', adult: 'לך' }[age]} יותר מלאחרים?`;
/** מה הבחירה עשתה לבגדים של היום המוצג. sameAsNormal: לא שינתה כלום */
export const feelNote = (feel, sameAsNormal) => (feel === 'normal' ? '' : sameAsNormal ? 'ביום הזה הבחירה לא משנה את הבגדים.' : `לכן הבגדים כאן ${feel === 'cold' ? 'חמים' : 'קלים'} יותר מהרגיל.`);
const WARM_DAY = 25; // מכאן מזהירים מכיסוי העגלה
/** משפט אחד מתחת לבגדים. בטיחות התינוק */
export function tipText(r, { age }) {
  if (age === 'baby') {
    if (r.hottest >= WARM_DAY) return r.items.some((i) => i.id === 'umbrella') ? 'הכיסוי רק בזמן הגשם, ומשאירים פתח לאוויר.' : 'לא מכסים את העגלה בשמיכה.';
    if (r.items.some((i) => i.id === 'coat')) return 'ברכב: בלי מעיל מתחת לחגורה.';
  }
  return '';
}
export const ALERT = {
  heat: ['עומס חום', 'להישאר בצל ולשתות הרבה'],
  snow: ['צפוי שלג', 'כדאי לבדוק את הודעות הרשויות'],
  maybe_snow: ['ייתכן שלג', 'כדאי לבדוק את הודעות הרשויות'],
  wind: ['רוח חזקה', ''],
  wind_umbrella: ['רוח חזקה', "עדיף גם קפוצ'ון, מטריה עלולה להתהפך"],
};
export const alertText = (a, age) => [ALERT[a][0], (age === 'baby' && BABY_ALERT[a]) || ALERT[a][1]];
/** תינוק לא הולך בשלג, אז בלי נעליים */
export const itemsFor = (items, age) => (age === 'baby' ? items.filter((i) => i.id !== 'boots') : items);
export const itemName = (i, age) => (age === 'baby' && BABY_NAME[i.id]) || (i.id === 'umbrella' ? (i.small ? 'מטריה קטנה' : 'מטריה') : NAME[i.id]);
export const itemParts = (i) => (i.parts?.length ? i.parts.map((p) => 'ל' + PART[p]).join(' ו') : '');

const nightWord = (n) => (n.early ? 'לפנות בוקר' : 'בלילה');
export function rainText({ certainty, amount }, night) {
  const a = AMOUNT[amount];
  const dry = certainty === 'no' ? 'לא' : 'כנראה לא';
  switch (certainty) {
    case 'yes': return `כן, ${a}`;
    case 'probably_yes': return `כנראה כן, ${a}`;
    case 'maybe': return `אולי, ${a}`;
    case 'snow': return 'כן, צפוי שלג' + (a ? `, וגם ${a}` : '');
    case 'maybe_snow': return 'ייתכן שלג' + (a ? `, וגם ${a}` : '');
  }
  if (night.level !== 'no') return `ביום ${dry}. ${nightWord(night)} ${night.level === 'yes' ? 'כן' : 'אולי'}, ${night.snow ? 'שלג' : AMOUNT[night.amount]}`;
  return dry + (a ? `. ואם יירד, ${a}` : '');
}

/** שעה משוערת, או '' כשאין שעה ברורה */
export function rainHoursText(rain, night) {
  const day = !['no', 'probably_no'].includes(rain.certainty), h = day ? rain.hours : night.hours;
  return hoursText(h);
}
function hoursText(h) {
  if (!h) return '';
  if (h.from === null) return `עד ${h.to}:00 בערך`;
  if (h.to === null) return `החל מ-${h.from}:00 בערך`;
  return h.to - h.from === 1 ? `בערך ב-${h.from}:00` : `בערך בין ${h.from}:00 ל-${h.to}:00`;
}

/** לאילו שעות שייכות המעלות של היום */
export const nowSpan = (hour, tillMidnight) => `${hour < 7 ? 'מ-7:00' : 'מעכשיו'} עד ${tillMidnight ? 'חצות' : '21:00'}`;
export const greeting = (hour) => (hour < 5 || hour >= 21 ? 'לילה טוב' : hour < 12 ? 'בוקר טוב' : hour < 17 ? 'צהריים טובים' : 'ערב טוב');

export function noteTexts(r, age) {
  const out = [], { certainty, when } = r.rain, snow = certainty.endsWith('snow');
  if (when && !r.rain.hours) {
    const at = when === 'all_day' ? 'לאורך היום' : `בעיקר ב${PART[when]}`;
    out.push(certainty.startsWith('maybe') ? `אם יירד ${snow ? 'שלג' : 'גשם'}: ${at}.` : `${snow ? 'השלג' : 'הגשם'}: ${at}.`);
  }
  if (r.night.level !== 'no' && !['no', 'probably_no'].includes(certainty)) {
    out.push(`${nightWord(r.night)} ${r.night.level === 'yes' ? 'צפוי גם' : 'אולי גם'} ${r.night.snow ? 'שלג' : 'גשם'}.`);
  }
  if (r.notes.includes('light_under')) out.push('כדאי בגד קל מתחת.');
  if (r.notes.includes('light_clothes')) out.push('כדאי בגד קל.');
  if (age === 'baby') {
    if (r.items.some((i) => i.id === 'coat')) out.push('ברכב: להוריד את המעיל לפני שחוגרים, ולשים שמיכה מעל הרצועות.');
    if (r.items.some((i) => i.id === 'coat' || i.id === 'sweater')) out.push('אם התינוק מזיע או שהבטן שלו חמה מאוד, מורידים שכבה.');
  }
  return out;
}

const RAIN_SHORT = { drops: 'טיפות', light: 'חלש', medium: 'בינוני', heavy: 'הרבה' };
/** גשם במילה או שתיים, לטבלת הימים הבאים */
export function shortRain({ certainty, amount }, night) {
  if (certainty === 'snow') return 'שלג';
  if (certainty === 'maybe_snow') return 'אולי שלג';
  if (certainty === 'no' || certainty === 'probably_no') {
    if (night.level === 'no') return certainty === 'no' ? 'לא' : 'כנראה לא';
    return `${night.level === 'yes' ? 'רק' : 'אולי'} ${nightWord(night)}`;
  }
  return ({ maybe: 'אולי ', probably_yes: 'כנראה ' }[certainty] ?? '') + RAIN_SHORT[amount];
}
export const pastRain = (d) => (!d?.rainKnown ? '–' : RAIN_SHORT[d.rain] ?? 'לא');
/** איך היה היום ההוא לעומת היום */
export function pastDelta(d) {
  if (!d || d.delta === null) return 'אין נתונים';
  return d.same ? 'דומה' : `${Math.abs(d.delta)}° יותר ${d.delta < 0 ? 'קר' : 'חם'}`;
}

/** id: 'today' | 'yesterday' */
export function dayWords(id) {
  if (id === 'today') return { button: 'היום', from: 'מהיום', like: 'כמו היום' };
  return { button: 'אתמול', from: 'מאתמול', like: 'כמו אתמול' };
}
export function compareText(c, w) {
  switch (c.kind) {
    case 'none': return 'אין נתונים ליום הזה.';
    case 'same': return `בערך ${w.like}`;
    case 'flip_cold_morning': return `בוקר קר יותר, צהריים חמים יותר ${w.from}`;
    case 'flip_warm_morning': return `בוקר חם יותר, צהריים קרים יותר ${w.from}`;
  }
  return `${c.kind.startsWith('much') ? 'הרבה' : 'קצת'} יותר ${c.kind.endsWith('colder') ? 'קר' : 'חם'} ${w.from}`;
}
export function compareDetail(c, w) {
  if (c.kind === 'none') return compareText(c, w);
  const rain = c.rain === 'added' ? ', וצפוי גשם' : c.rain === 'dropped' ? ', ובלי גשם' : '';
  const d = (n) => `${Math.abs(n)} מעלות ${n < 0 ? 'פחות' : 'יותר'}`;
  const how = c.kind === 'same' ? 'הפרש של מעלה אחת לכל היותר'
    : c.kind.startsWith('flip') ? `בבוקר בערך ${d(c.morning)}, בצהריים בערך ${d(c.noon)}` : `בערך ${d(c.delta)}`;
  return `${compareText(c, w)}${rain}. ${how}.`;
}
