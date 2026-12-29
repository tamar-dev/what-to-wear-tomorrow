// בונה 24 שעות מתוך תיאור קצר בסגנון טבלת האפיון
export function day({ T = [22, 22, 22], X, P = 0, R = [0, 0, 0], UV = 0, G = 0, S = 0, Pn = 0, Rn = 0, oneHour = false } = {}) {
  const hs = Array.from({ length: 24 }, (_, h) => {
    const night = h < 7 || h >= 21, part = h < 10 ? 0 : h < 17 ? 1 : 2;
    return { feels: night ? 10 : T[part], temp: night ? 10 : T[part], pop: night ? Pn : P, rain: 0, snow: 0, gust: G, uv: UV };
  });
  if (X !== undefined) hs[12].temp = X;
  [7, 10, 17].forEach((h, i) => { if (oneHour) hs[h].rain = R[i]; else { hs[h].rain = R[i] / 2; hs[h + 1].rain = R[i] / 2; } });
  hs[8].snow = S;
  hs[22].rain = Rn;
  return hs;
}
