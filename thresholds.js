// כל הספים במקום אחד. שינוי כאן אינו דורש שינוי בלוגיקה.
// מפתח שמסתיים ב-below אינו כולל את הסף; כל השאר כוללים אותו.
// הטמפרטורות הן "מרגיש כמו" של Open-Meteo. רוב הערכים הם שיקול דעת ודורשים כיול.
export const thresholds = Object.freeze({
  coat_below: 12,
  sweater_below: 20,
  very_cold_below: 5,
  hot_from: 30,
  heavy_heat_from: 35,
  uv_from: 6,
  sun_feels_from: 20, // מתחת לזה לא מציעים כובע שמש גם כשהקרינה גבוהה. לא תלוי באדם
  rain_prob_yes: 50,
  rain_prob_maybe: 30,
  rain_mm_yes: 0.3,
  rain_mm_alone: 1.0,
  rain_sure_prob: 80,
  rain_none_prob_below: 10,
  rain_mm_medium: 2,
  rain_mm_heavy: 10,
  rain_mm_heavy_hour: 5,
  snow_cm_from: 0.5,
  gust_from: 50,
  same_delta: 1,
  feels_gap_from: 2, // מאיזה הפרש מציגים גם "מרגיש כמו" ליד המעלות
  much_delta_from: 5,
  flip_from: 3,
  rain_mm_hour: 0.1, // משעה כזאת נספר "יורד גשם" כשמחפשים שעה משוערת
  rain_main_share: 0.8, // איזה חלק מהגשם צריך לרדת ברצף אחד כדי לציין שעה
  far_from_days: 4, // מכמה ימים קדימה לא אומרים "כן" או "לא" בטוח, ולא מציינים שעת גשם
  evening_from: 17, // מאיזו שעה מוצג גם "מחר" מתחת ל"היום"
});

// למי מלבישים. הערכים הם תוספת במעלות לספים שלמעלה: מספר חיובי = להתלבש חם יותר.
// תינוק: שכבה אחת יותר ממבוגר (NHS, האקדמיה האמריקאית לרפואת ילדים), וחום משפיע עליו מוקדם יותר.
// גודל ההפרשים הוא שיקול דעת ודורש כיול.
export const AGES = Object.freeze({
  baby: { coat_below: 4, sweater_below: 3, very_cold_below: 4, hot_from: -2, heavy_heat_from: -2 },
  child: { coat_below: 2, sweater_below: 1, very_cold_below: 2 },
  adult: {},
});
// למי שקר לו יותר או חם לו יותר מלאחרים: משנים רק שכבות, לא אזהרות חום ולא גשם
export const FEELS = Object.freeze({ cold: 3, normal: 0, hot: -3 });
const LAYERS = ['coat_below', 'sweater_below', 'very_cold_below'];
const SWEATER_MAX = 24; // מכאן ומעלה אף אחד לא צריך סוודר, גם לא תינוק
const BABY_COAT_MAX = 16; // גם תינוק שקר לו יותר: להלביש יותר מדי מסוכן לתינוק

export function forPerson({ age, feel }, th = thresholds) {
  const out = { ...th };
  for (const [k, d] of Object.entries(AGES[age] ?? {})) out[k] += d;
  for (const k of LAYERS) out[k] += FEELS[feel] ?? 0;
  out.sweater_below = Math.min(out.sweater_below, Math.max(SWEATER_MAX, th.sweater_below));
  if (age === 'baby') out.coat_below = Math.min(out.coat_below, Math.max(BABY_COAT_MAX, th.coat_below));
  return Object.freeze(out);
}
