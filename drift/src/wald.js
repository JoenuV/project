// Dichter Bergwald für Akina nach Luftbildern der GSI und Fotos vom echten Pass: Hecke bis an die Leitplanke, Kronen über dem Strassenrand, dahinter wird es dunkel.
// Die Reihen kommen von vorn nach hinten ins Netz: was vorn steht, verdeckt den Rest, und der muss nicht mehr berechnet werden
const SEG = 30;
export function wald({ T, r, W, gy, board, cell, prof, i0, scene }) {
  const nah = { dorf: 13.5, hof: -11, rast: -17, ziel: -31 }[scene] ?? 0, tint = (k, b = .22) => { const v = k * (.9 + r() * b); return [v, v, v * (.9 + r() * .15)]; }, baum = () => cell(r() < .62 ? 1 : 0);
  // Platz neben der Strasse: bei Häusern bleibt es frei, in der Kehre höchstens so breit, dass nichts in die andere Strasse ragt
  const pflanze = (i, g, a, w, h, tief, uv, tw, col) => {
    const mitten = i > i0 + 1 && i < i0 + SEG - 2, d = W + a; if (nah && Math.sign(nah) === g && mitten && a < Math.abs(nah) + w * .35) return; if (scene === 'galerie' && mitten && a < 1.6 + w * .5) return; if (scene === 'schrein' && g > 0 && Math.abs(i - i0 - 15) < 6 && a < 17) return; if (scene === 'ziel' && g > 0 && Math.abs(i - i0 - 11.5) < 5 && a < 4) return;
    const R = T.room(i, g).d; if (R < 90) { const frei = (2 * R - d - W - 1) * 2; if (d > R - .6 || frei < 2) return; if (frei < w) { h *= Math.max(.5, frei / w); w = frei; } }
    const hoch = a < 28 ? gy(i, g * d) : T.boden(i, g * d); board(i, g * d, hoch - tief, w, h, uv, tw * g, col); };
  const blick = [-1, 1].map((g) => { const p = prof[15]; return !scene && (g < 0 ? p.l2 < -9 : p.r2 < -9) && r() < .16; }); // ab und zu eine Lücke mit Blick ins Tal
  for (const [k, g] of [[0, -1], [1, 1]]) {
    for (let j = 0; j < 19; j++) { const z = 1.7 + r() * 1.3; pflanze(i0 + Math.min(29, (j * 1.58 + r()) | 0), g, 1.25 + r() * .5, z * 1.7, z, .35, cell(2), -.9 + r() * .7, tint(.95)); }
    for (let j = 0; j < 12; j++) { const z = 3 + r() * 1.8; pflanze(i0 + Math.min(29, (j * 2.5 + r() * 2) | 0), g, 3 + r() * 1.6, z * 1.5, z, .6, cell(2), -.7 + r() * .9, tint(.68)); }
    if (blick[k]) continue;
    for (let j = 0; j < 13; j++) { const z = 10 + r() * 4.5; pflanze(i0 + Math.min(29, (j * 2.3 + r() * 2) | 0), g, 3.6 + r() * 2.2, z * (.95 + r() * .2), z, .5, baum(), -.45 + r() * .7, tint(.88)); }
    for (let j = 0; j < 15; j++) { const z = 10 + r() * 5; pflanze(i0 + Math.min(29, (j * 2 + r() * 2) | 0), g, 7 + r() * 6, z * 1.05, z, .8, baum(), -.5 + r() * .8, tint(.60)); }
    for (let j = 0; j < 15; j++) { const z = 11 + r() * 6; pflanze(i0 + Math.min(29, (j * 2 + r() * 2) | 0), g, 13.5 + r() * 11, z * 1.1, z, 1, baum(), -.5 + r(), tint(.44)); }
  }
  for (let j = 0; j < 40; j++) { const z = 10 + r() * 6; pflanze(i0 + ((r() * SEG) | 0), j % 2 ? 1 : -1, 28 + r() * 62, z, z, z * .38, baum(), r() - .5, tint(.72)); } // Kronen, die aus dem Blätterdach ragen
}
