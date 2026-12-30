import * as THREE from 'three';
import { arcade } from './shader.js';
import { buildMiata } from './miata.js';
import { buildHachi, buildKaze, buildOni, buildYuki, buildR32, buildKing, buildKei, buildKaefer, buildStreife } from './fleet.js';
import { buildTruck } from './truck.js';
import { buildDelo } from './delo.js';
const BUILD = { hachi: buildHachi, kaze: buildKaze, oni: buildOni, yuki: buildYuki, r32: buildR32, king: buildKing, miata: buildMiata, kei: buildKei, truck: buildTruck, delo: buildDelo, kaefer: buildKaefer, streife: buildStreife };
// Farben von Scheinwerfern und Nebellampen; Lampen als Bild tragen userData.head
const HEAD = new Set([0xfff3b0, 0xfff0a8, 0xfffbe4, 0xffe98a, 0xf0cf4a, 0xd9b23a, 0xffffff]);
// lights(k): 1 = Licht an, 0 = aus (Scheinwerfer dunkles Glas, Rückleuchten dunkelrot). day: am Tag beleuchtet die Sonne das rote Glas, mit Licht leuchtet es noch heller. shine: auf dem Foto am Tag so hell wie beim Bremsen, sonst sähe man es kaum
export function buildCar(id) {
  const m = BUILD[id](), own = new Map(), raw = m.brake; let on = false, k = 1, sun = 0, glow = false;
  m.root.traverse((o) => { const a = o.material; if (!a?.isMeshBasicMaterial || a.vertexColors || !(a.userData.head || (!a.map && HEAD.has(a.color.getHex())))) return; if (!own.has(a)) own.set(a, Object.assign(arcade(THREE.MeshBasicMaterial.prototype.clone.call(a), 'lamp'), { userData: { base: a.color.clone(), glass: new THREE.Color(a.map ? 0xccd3e0 : 0x8a93a6) } })); o.material = own.get(a); });
  const apply = () => { raw(on || glow); const g = on ? 1 : Math.max(.3 + .7 * k, sun * (.86 + .64 * k)); for (const t of m.tails) if (t.map) t.color.setRGB(g * (1 + .45 * k * (1 - sun)), g, g); else t.color.multiplyScalar(g); m.plate?.color.setScalar(.42 + .58 * sun); for (const h of own.values()) h.color.copy(h.userData.glass).multiplyScalar(.5 + .5 * sun).lerp(h.userData.base, k); /* am Tag klares Glas, nachts dunkel */ };
  // Mitte der beiden Hauptscheinwerfer (Klappen offen): Anker je Seite in der Lampe selbst, Nebellampen darunter zählen nicht
  m.pop?.(1); m.root.updateMatrixWorld(true); const pts = [], P = new THREE.Vector3(); m.root.traverse((o) => { if (![...own.values()].includes(o.material)) return; const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { P.fromBufferAttribute(a, i); const l = P.clone(); P.applyMatrix4(o.matrixWorld); if (P.z < -1) pts.push({ o, l, x: P.x, y: P.y }); } });
  const top = Math.max(...pts.map((p) => p.y)), mid = (s) => { const l = pts.filter((p) => p.x * s > .15 && p.y > top - .24); if (!l.length) return null; const o = l[0].o, q = l.filter((p) => p.o === o), b = new THREE.Box3().setFromPoints(q.map((p) => p.l)); return { o, c: b.getCenter(new THREE.Vector3()) }; }; m.lens ??= m.pods ? [-1, 1].map((s, i) => { const [y, z] = m.pods[i] ? m.pivot : [0, 0]; return { o: m.pods[i] ?? m.body, c: new THREE.Vector3(s * m.eyes[0], m.eyes[1] - y, m.eyes[2] - z) }; }) : [mid(-1), mid(1)].filter(Boolean);
  m.heads = own.size; m.brake = (v) => { on = v; apply(); }; m.lights = (v, day = 0, shine = false) => { shine = shine && v > .5; if (v !== k || day !== sun || shine !== glow) { k = v; sun = day; glow = shine; apply(); } }; return m;
}
