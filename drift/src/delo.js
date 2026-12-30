import * as THREE from 'three';
import { patch, basic, paint } from './carparts.js';
import { buildModel, X2, range, ss } from './model.js';
// DeLorean: die Form kommt aus der 3D-Datei, hier stehen Klappräder, Licht nach unten und die Düsen
const LIFT = .36;
const softTex = () => { const m = paint(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(236,250,255,.95)'); g.addColorStop(.35, 'rgba(170,225,255,.5)'); g.addColorStop(1, 'rgba(120,200,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }); return Object.assign(m, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); };
const jetTex = () => { const m = paint(32, 128, (x) => { const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(225,246,255,.62)'); g.addColorStop(.5, 'rgba(170,225,255,.24)'); g.addColorStop(1, 'rgba(140,210,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 128); }); return Object.assign(m, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); };

export function buildDelo() {
  const m = buildModel('delo', { air: true, ink: .009, lines: 44, lack: .2, fein: .92, matt: '6c7484' }), { root, body } = m, core = basic(0xe6fbff), arms = [], soft = softTex(), jet = jetTex(), light = new THREE.Group(); root.add(light);
  // Räder: st lenkt, arm klappt, sp dreht. Aus der Nabe strahlt beim Schweben Licht nach unten
  m.wheels.forEach(({ st, sp }) => {
    const arm = new THREE.Group(), x = Math.sign(st.position.x), z = st.position.z; st.add(arm); arm.add(sp);
    const hub = patch([0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const P = (k) => [x * .125, Math.sin(k * .7854) * .15, Math.cos(k * .7854) * .15]; return [P(i), P(i + 1), [x * .125, 0, 0], [x * .125, 0, 0]]; }), core); arm.add(hub);
    const cone = patch(range(0, 9, 10).slice(0, 10).map((_, i) => { const P = (k, r, y) => [Math.cos(k * .62832) * r, y, Math.sin(k * .62832) * r]; return [P(i, .3, -LIFT - .14), P(i + 1, .3, -LIFT - .14), P(i + 1, .15, -.09), P(i, .15, -.09)]; }), jet), spot = patch([[[-.62, 0, -.62], [.62, 0, -.62], [.62, 0, .62], [-.62, 0, .62]]], soft); spot.position.set(x * .72, .035, z); light.add(spot); st.add(cone); arms.push({ arm, hub, cone, x });
  });
  const pop = (k) => { const e = ss(0, 1, k); body.position.y = LIFT * e; light.visible = k > .02; soft.opacity = jet.opacity = e; for (const a of arms) { a.arm.rotation.z = -a.x * 1.5708 * ss(0, .75, k); a.arm.position.set(-a.x * .07 * e, -.13 * e, 0); a.hub.visible = a.cone.visible = k > .3; } root.userData.air = k; }; pop(0);
  const fly = (h) => { light.visible = light.visible && h < 4.5; light.position.y = -h; light.scale.set(1 + h * .22, 1, 1 + h * .22);  for (const a of arms) a.cone.scale.y = 1 + 2.2 * Math.min(1, h); }; // die Lichtkreise bleiben am Boden, ganz hoch oben gibt es keine mehr, dafür längere Strahlen
  // Düsen hinten: innen glüht es, nach hinten schiesst ein Lichtstrahl. k: 0 aus, 1 voll
  const beam = jetTex(), halo = softTex(), jets = new THREE.Group(), rays = []; body.add(jets); for (const x of X2) { const g = new THREE.Group(), tubeOf = (r0, r1, l) => patch(range(0, 9, 10).slice(0, 10).map((_, i) => { const P = (k, r, z) => [Math.cos(k * .62832) * r, Math.sin(k * .62832) * r, z]; return [P(i, r1, l), P(i + 1, r1, l), P(i + 1, r0, 0), P(i, r0, 0)]; }), beam); g.position.set(x * .57, .29, 2.06);
    g.add(tubeOf(.066, .15, 1.5), tubeOf(.04, .06, 1.05), patch([[[-.26, -.26, .09], [.26, -.26, .09], [.26, .26, .09], [-.26, .26, .09]]], halo), patch(range(0, 1, 12).slice(1).map((_, i) => { const P = (k) => [Math.cos(k * .5236) * .064, Math.sin(k * .5236) * .064, -.03]; return [P(i), P(i + 1), [0, 0, -.03], [0, 0, -.03]]; }), core)); jets.add(g); rays.push(g); }
  const thrust = (k) => { jets.visible = k > .02; beam.opacity = halo.opacity = Math.min(1, .25 + k); for (const g of rays) { g.children[0].scale.z = .25 + k * 1.15; g.children[1].scale.z = .2 + k; g.children[2].scale.setScalar(.5 + k * .7); } }; thrust(0);
  return Object.assign(m, { thrust, flux: true, pipes: [[-.57, .29, 2.12, 1.2], [.57, .29, 2.12, 1.2]], lamps: X2.map((x) => new THREE.Vector3(x * .48, .8, 2.08)), eyes: [.58, .67, -2.02], pop, fly });
}
