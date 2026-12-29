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
  much_delta_from: 5,
  flip_from: 3,
  default_tomorrow_from: 12, // מאיזו שעה נפתחים על "מחר"
});
