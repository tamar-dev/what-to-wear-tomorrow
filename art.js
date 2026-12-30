// איורים מקוריים. viewBox אחיד 100x112, נקודת התלייה ב-(50,0)
const K='#12303F';
const art=b=>`<svg viewBox="0 0 100 112" aria-hidden="true" stroke="${K}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none">${b}</svg>`;
const loop='<path d="M50 -4v12"/>';
const SHIRT=(c,y=0)=>`<path transform="translate(0 ${y})" fill="${c}" d="M37 12Q50 23 63 12L82 20 95 42 79 51 74 44V90H26V44L21 51 5 42 18 20Z"/>`;
export const ART={
 coat:art(`${loop}<path fill="#FFC52E" d="M35 22 16 34 4 80 19 85 25 62V108H75V62L81 85 96 80 84 34 65 22Z"/><path fill="#E8A20C" d="M31 27Q32 4 50 4T69 27Q50 44 31 27Z"/><path fill="#8A5A00" d="M39 25Q40 13 50 13T61 25Q50 33 39 25Z"/><path d="M50 37V108"/><path d="M31 80h12M57 80h12"/><g fill="${K}" stroke="none"><circle cx="56" cy="48" r="3"/><circle cx="56" cy="62" r="3"/><circle cx="56" cy="95" r="3"/></g>`),
 sweater:art(`${loop}<path fill="#2B8A6B" d="M36 12 18 22 4 78 19 83 27 56V100H73V56L81 83 96 78 82 22 64 12Z"/><path fill="#1D6A51" d="M36 12Q50 4 64 12L61 21Q50 27 39 21Z"/><path stroke="#FFF3D6" stroke-width="5" d="M29 49l7-7 7 7 7-7 7 7 7-7 7 7"/><path stroke="#FFF3D6" stroke-width="4" d="M29 63H71M29 73H71"/><path fill="#1D6A51" d="M27 89H73V101H27Z"/><path stroke-width="2" d="M36 89v12M45 89v12M55 89v12M64 89v12M6 71l15 5M94 71l-15 5"/>`),
 umb:art(`<path d="M50 -4V104Q50 111 58 111T66 103" stroke-width="5"/><path fill="#E0452F" d="M4 58A46 48 0 0 1 96 58Q85 47 73 58 62 47 50 58 38 47 27 58 15 47 4 58Z"/><path fill="#FF9C86" d="M50 10Q29 24 27 58 38 47 50 58 62 47 73 58 71 24 50 10Z"/><path d="M50 10V58"/>`),
 maybe:art(`<path stroke-width="4" d="M50 2V60"/><path fill="#E0452F" d="M14 38A36 34 0 0 1 86 38Q77 30 68 38 59 30 50 38 41 30 32 38 23 30 14 38Z"/><path fill="#FF9C86" d="M50 4Q34 15 32 38 41 30 50 38 59 30 68 38 66 15 50 4Z"/><path fill="#9DB9C4" d="M20 74Q20 52 50 52T80 74V109H20Z"/><path fill="#C9DDE4" d="M31 80H69V102H31Z"/><path d="M31 80H69M50 80v7M20 76q-10 3-10 14v14h10M80 76q10 3 10 14v14H80"/>`),
 sun:art(`${loop}<path fill="#F2CB72" d="M26 40Q26 8 50 8T74 40Z"/><path fill="#E0452F" d="M26 32H74V42H26Z"/><ellipse cx="50" cy="44" rx="46" ry="9" fill="#F2CB72"/><rect x="37" y="68" width="26" height="42" rx="7" fill="#7CC7EE"/><path fill="#1769AA" stroke="none" d="M39 84q6-4 11 0t11 0V103q0 5-5 5H44q-5 0-5-5Z"/><rect x="42" y="58" width="16" height="10" rx="3" fill="#fff"/>`),
 light:art(`${loop}<path d="M30 14 50 5 70 14"/>${SHIRT('#FFF',4)}<path stroke="#F08A24" stroke-width="5" d="M29 56H71M29 68H71"/>`),
 warm:art(`<circle cx="50" cy="9" r="9" fill="#fff"/><path fill="#7A4FA3" d="M24 44Q24 16 50 16T76 44Z"/><path stroke="#E9D9F6" stroke-width="4" d="M30 34l7-7 7 7 6-7 7 7 7-7 6 7"/><rect x="19" y="42" width="62" height="13" rx="6" fill="#E9D9F6"/><path fill="#7A4FA3" d="M20 102V82Q20 68 31 68T42 82V84Q49 78 50 85T42 98V102ZM80 102V82Q80 68 69 68T58 82"/><path fill="#7A4FA3" d="M80 102V82Q80 68 69 68T58 82V84Q52 78 50 85T58 98V102Z"/><path fill="#E9D9F6" d="M19 100H43V110H19ZM57 100H81V110H57Z"/>`),
 boots:art(`${loop}<path d="M50 8 27 22M50 8 73 22"/><path fill="#D9472F" d="M14 22H40V76Q50 80 50 94V102H14ZM60 22H86V76Q96 80 96 94V102H60Z"/><path fill="#8F2413" d="M12 98H50V108H12ZM58 98H96V108H58ZM14 22H40V32H14ZM60 22H86V32H60Z"/>`),
 stroller:art(`<path fill="#9DB9C4" d="M14 58H82Q80 86 58 86H38Q16 86 14 58Z"/><path fill="#E0452F" d="M14 58Q14 20 50 20V58Z"/><path d="M50 58 24 32"/><path fill="#DDF1FA" fill-opacity=".75" d="M8 62Q6 12 50 12 86 12 88 62Z"/><path d="M82 58 95 40" stroke-width="5"/><path d="M36 86 30 96M60 86 66 96"/><circle cx="29" cy="99" r="9" fill="#fff"/><circle cx="67" cy="99" r="9" fill="#fff"/><path stroke="#1769AA" d="M66 26l-4 9M76 36l-4 9M62 44l-3 7"/><path d="M50 -4v16"/>`),
 babysun:art(`<path d="M50 -4V50"/><path fill="#E0452F" d="M4 46A46 38 0 0 1 96 46Q85 38 73 46 62 38 50 46 38 38 27 46 15 38 4 46Z"/><path fill="#FF9C86" d="M50 8Q30 18 27 46 38 38 50 46 62 38 73 46 70 18 50 8Z"/><path fill="#F2CB72" d="M30 86Q30 58 50 58T70 86Z"/><path fill="#1769AA" d="M30 79H70V88H30Z"/><ellipse cx="50" cy="91" rx="34" ry="8" fill="#F2CB72"/><path d="M34 98Q37 109 50 109T66 98"/>`),
 plain:art(`${loop}<path d="M30 12 50 4 70 12"/><g transform="translate(13 2) scale(.74)">${SHIRT('#F2B64C')}</g><path fill="#3E7FA8" d="M31 72H69L73 110H55L50 86 45 110H27Z"/>`)
};
const ico=(b,s=24)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
export const PIN=ico('<path d="M12 22S4.500 14.500 4.500 9.500a7.500 7.500 0 0 1 15 0C19.500 14.500 12 22 12 22Z"/><circle cx="12" cy="9.500" r="2.500"/>',22);
export const MOON=ico('<path fill="currentColor" d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500Z"/>',20);
export const SUN=ico('<circle cx="12" cy="12" r="4.500" fill="currentColor"/><path d="M12 1.500v3M12 19.500v3M1.500 12h3M19.500 12h3"/>',20);
const face=b=>`<svg width="30" height="30" viewBox="0 0 30 30" fill="none" stroke="${K}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
const look=(y)=>`<path stroke-width="2.6" d="M11.500 ${y}v.2M18.500 ${y}v.2"/><path d="M12 ${y+4.500}q3 2.500 6 0"/>`;
export const FACE={
 baby:face(`<circle cx="15" cy="16" r="11" fill="#FBE0C3"/><path d="M15 5q-3 4 1 5"/>${look(15)}`),
 child:face(`<circle cx="15" cy="17" r="10" fill="#FBE0C3"/><path fill="#E0452F" d="M5 14Q5 4 15 4T25 14Z"/><path d="M25 14h3"/>${look(18)}`),
 adult:face(`<path fill="#2B8A6B" d="M3 29Q4 21 15 21T27 29Z"/><circle cx="15" cy="12" r="9" fill="#FBE0C3"/><path fill="#7A4E22" d="M6 11Q6 2 15 2T24 11Q18 10 15 6 12 10 6 11Z"/>${look(13)}`)
};
export const COLD=ico('<path d="M12 2v20M3.300 7l17.400 10M20.700 7 3.300 17"/>',18);
export const WARM=ico('<circle cx="12" cy="12" r="4.500" fill="currentColor"/><path d="M12 1.500v3M12 19.500v3M1.500 12h3M19.500 12h3"/>',18);
export const DOWN=ico('<path d="M5 9l7 7 7-7"/>',18);
export const FLAKE=ico('<path d="M12 2v20M3.300 7l17.400 10M20.700 7 3.300 17M9 3.500l3 3 3-3M9 20.500l3-3 3 3"/>',34);
export const WIND=ico('<path d="M2 8h11a3 3 0 1 0-3-3M2 13h17a3 3 0 1 1-3 3M2 18h8a2.500 2.500 0 1 1-2 3"/>',34);
export const HOT=ico('<circle cx="12" cy="12" r="4.500" fill="currentColor"/><path d="M12 1.500v3M12 19.500v3M1.500 12h3M19.500 12h3M4.500 4.500l2 2M17.500 17.500l2 2M4.500 19.500l2-2M17.500 6.500l2-2"/>',34);
export const NONET=ico('<path d="M3 3l18 18M2 9a15 15 0 0 1 5-3M22 9a15 15 0 0 0-10-4M6 13.500a9 9 0 0 1 4-2M18 13.500l-2-1.500"/><circle cx="12" cy="19" r="1.500" fill="currentColor"/>',22);

/* ציור הגשם: כמות = מספר וגודל הטיפות; ספק = קו מקווקו, טיפות חלולות וסימן שאלה; "לא" = טיפה מחוקה */
export function rainArt(k,amt){
 const D=(x,y,s,f)=>`<path transform="translate(${x} ${y}) scale(${s})" d="M0 0Q9 13 0 18-9 13 0 0Z" ${f?'fill="#1769AA" stroke="none"':'fill="#fff" stroke="#1769AA" stroke-width="2.500"'}/>`;
 const svg=b=>`<svg viewBox="0 -5 84 71" aria-hidden="true" fill="none" stroke="${K}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${b}</svg>`;
 if(k==='no'||k==='pno'){const d=k==='pno'?'stroke-dasharray="5 6"':'';
  return svg(`<path ${d} fill="#DCEBF4" stroke="#1769AA" d="M42 6Q68 40 57 52 42 66 27 52 16 40 42 6Z"/><path stroke-width="6" stroke="#fff" d="M16 56 68 12"/><path stroke-width="5" d="M16 56 68 12"/>`);}
 const m=k==='maybe'||k==='msnow', full=!m;
 const cloud=`<path fill="${m?'#fff':'#B9CBD3'}" ${m?'stroke-dasharray="5 6"':''} d="M22 34a12 12 0 0 1 1-24 17 17 0 0 1 32-2 13 13 0 0 1 7 26Z"/>`+(m?`<path d="M37 14q1-6 6-6t6 5q0 4-6 7M43 26v.2" stroke-width="4"/>`:'');
 if(k==='snow'||k==='msnow')return svg(cloud+[[20,48],[42,54],[64,48]].map(([x,y])=>`<path stroke="#1769AA" stroke-width="2.500" d="M${x} ${y-7}v14M${x-6} ${y-3.500}l12 7M${x+6} ${y-3.500}l-12 7"/>`).join(''));
 const moon=k==='night'?`<path fill="#FFD257" stroke-width="2.500" d="M79 14A11 11 0 1 1 66-1a9 9 0 0 0 13 15Z"/>`:'';
 const P={drops:[[30,44,.5],[43,50,.5],[55,44,.5]],weak:[[32,41,1],[52,41,1]],mid:[[20,40,1.150],[35,44,1.150],[50,40,1.150],[65,44,1.150]],heavy:[[12,37,1.100],[27,37,1.100],[42,37,1.100],[57,37,1.100],[72,37,1.100],[19,50,.9],[34,50,.9],[50,50,.9],[65,50,.9]]}[amt];
 return svg(moon+cloud+P.map(([x,y,s])=>D(x,y,s,full)).join(''));
}
/* מדחום: גובה הנוזל וחץ, לא צבע בלבד */
export function thermo(l){const y=l==='f'?16:16-l*4.5,arrow=l==='f'?'<path d="M25 13V5l-3 3M25 5l3 3M33 19v8l-3-3M33 27l3-3"/>':l===0?'<path d="M24 13h9M24 19h9"/>':(n=>Array.from({length:Math.abs(l)},(_,i)=>`<path transform="translate(${i*11-1} 0)" d="${n>0?'M28 22V11M23.500 15.500L28 11l4.500 4.500':'M28 11V22M23.500 17.500L28 22l4.500-4.500'}"/>`).join(''))(l);
 return `<svg width="50" height="36" viewBox="0 0 46 34" fill="none" stroke="${K}" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path fill="#fff" d="M7 20V6a4 4 0 0 1 8 0v14a7 7 0 1 1-8 0Z"/><circle cx="11" cy="25.500" r="3.500" fill="#E0452F" stroke="none"/><path stroke="#E0452F" stroke-width="3" d="M11 25V${y-2}"/>${arrow}</svg>`;}

