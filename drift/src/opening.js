// Vorspann beim Öffnen der App: das Auto driftet nachts die Strasse herunter ins Bild und kommt genau dort zum Stehen, wo es in der Garage steht
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
// Zeiten in Sekunden: STOP Auto steht, NAME der Titel schlägt ein, OUT die Kamera fährt in die Garage, END fertig
export const STOP = 2.35, NAME = 1.55, OUT = 4.3, END = 5.35, FAR = 58;
// Lage zur Zeit t: back = Meter vor dem Ziel, side = quer daneben, v = Tempo, beta = Winkel des Autos
export function slide(t) {
  const u = clamp(t / STOP), r = 1 - u, back = FAR * r ** 2.3, v = t >= STOP ? 0 : (FAR * 2.3 / STOP) * r ** 1.3;
  const beta = 1.15 * ss(.14, .4, u) * (1 - ss(.78, .99, u)) - .07 * Math.sin(clamp((t - STOP * .97) / .5) * Math.PI) * (t < STOP * .97 ? 0 : 1);
  return { back, side: 3.1 * r ** 1.6, v, beta, brake: u > .45 && t < STOP };
}
// Kamera tief am Boden vor dem Auto: Meter vor dem Ziel, quer, Höhe, Blickpunkt (wie stark sie dem Auto folgt), Öffnung und Schieflage
export function lens(t, port, big = 1) {
  const hit = t < NAME ? 0 : Math.exp(-(t - NAME) * 7), go = clamp(t / OUT); return { f: (port ? 7.4 : 5.9) * big - go * .7, r: (port ? -1.6 : -2.2) * big + go * .4, h: .3 + go * .12, up: (port ? 1.5 : 1.42) * big, follow: 1 - ss(STOP * .4, STOP * .95, t) * .9, fov: (port ? 56 : 43) * (1 + hit * .22), lean: (port ? .05 : .09) * (1 - go * .6), shake: hit * .12 };
}
// 0 im Vorspann, 1 in der Garage
export const blend = (t) => ss(OUT, END, t);
