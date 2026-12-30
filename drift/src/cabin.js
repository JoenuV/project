// Perspektiven beim Fahren: feste Kamera hinten über dem Auto, Motorhaube, Fahrersitz (Cockpit in cockpit.js) und Drohne

export const VIEWS = ['Chase', 'Fixed', 'Hood', 'Driver', 'Drone'];
// Masse je Auto (vorn ist -z): cut Unterkante der Frontscheibe [y, z], roof Oberkante [y, z], w halbe Breite innen, eye Augen (rechts in Japan, links bei Miata, Käfer, Twingo und DeLorean),
// hood Kamera auf der Haube [y, z], back feste Kamera hinten [y, z]
export const SEATS = {
  hachi: { cut: [.88, -.68], roof: [1.25, 0], w: .72, eye: [.36, 1.09, .24], hood: [1.13, -.62] },
  kaze: { cut: [.77, -.95], roof: [1.13, -.1], w: .74, eye: [.36, .985, .24], hood: [1.02, -.88] },
  r32: { cut: [.9, -.95], roof: [1.26, -.1], w: .75, eye: [.36, 1.1, .24], hood: [1.15, -.88] },
  oni: { cut: [.82, -.95], roof: [1.2, -.08], w: .74, eye: [.39, 1.04, .34], hood: [1.08, -.88] },
  yuki: { cut: [.91, -1.02], roof: [1.32, -.12], w: .74, eye: [.35, 1.11, .2], hood: [1.22, -.95] },
  miata: { cut: [.87, -.66], roof: [1.17, -.16], w: .7, eye: [-.38, 1.055, .34], hood: [1.12, -.6] },
  kaefer: { cut: [1.05, -.66], roof: [1.37, -.4], w: .6, eye: [-.29, 1.19, .1], hood: [1.3, -.86] },
  kei: { cut: [.95, -1.56], roof: [1.66, -1.06], w: .7, eye: [.32, 1.37, -.42], hood: [1.12, -1.74] },
  king: { cut: [1.0, -1.02], roof: [1.37, -.35], w: .74, eye: [-.37, 1.18, .12], hood: [1.19, -.72] },
  streife: { cut: [.905, -.77], roof: [1.262, -.06], w: .7, eye: [.35, 1.1, .3], hood: [1.12, -.72], back: [3.15, 3.4] },
  delo: { cut: [.77, -1.2], roof: [1.19, -.32], w: .78, eye: [-.36, 1.01, .14], hood: [1.06, -1.1] },
};
const BACK = [3.15, 3.3];
// Kamera im Auto: Ort, Blick (yaw nach rechts, pitch nach unten) und Öffnung. Im Drift schaut sie etwas dorthin, wohin das Auto rutscht, hochkant mehr, dort ist das Bild schmal
export function seat(view, id, beta, port) {
  const S = SEATS[id], slip = -Math.max(-1.1, Math.min(1.1, beta)); if (view === 1) { const [y, z] = S.back ?? BACK; return { at: [0, y, z], yaw: slip * (port ? .4 : 0), pitch: port ? .36 : .32, fov: port ? 70 : 58 }; }
  if (view === 2) return { at: [0, ...S.hood], yaw: slip * (port ? .62 : .35), pitch: port ? .1 : .09, fov: port ? 74 : 58 };
  return { at: S.eye, yaw: slip * (port ? .62 : .42) - (port ? .1 : .05) * Math.sign(S.eye[0]), pitch: port ? .17 : .15, fov: port ? 78 : 62 };
}
// Winkel des Lenkrads aus dem Lenkeinschlag der Vorderräder: im Drift sieht man das Gegenlenken
export const turnOf = (c) => (c.drift ? -c.beta * .75 + c.steer * .1 : c.steer * .4) * 3.1;
export const TOP = { true: 150 / 2.23694, false: 240 / 3.6 }; // Ende des Tachos in m/s, je nach Einheit
