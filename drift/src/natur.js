import * as THREE from 'three';
import { NATUR } from './shader.js';
import baum from './natur/baum.webp';
import baumn from './natur/baumn.webp';
import bluete from './natur/bluete.webp';
import strasse from './natur/strasse.webp';
import strassen from './natur/strassen.webp';
import gras from './natur/gras.webp';
import grasn from './natur/grasn.webp';
import fels from './natur/fels.webp';
import felsn from './natur/felsn.webp';
import mauer from './natur/mauer.webp';
import mauern from './natur/mauern.webp';
import palme from './natur/palme.webp';
import sand from './natur/sand.webp';
import sandn from './natur/sandn.webp';
import fuji from './natur/fuji.webp';
// Echte Bäume und Oberflächen für «Realistic» (Poly Haven, CC0, aufbereitet mit tools/natur). Farbe und dazu Normale x, y mit Rauheit bzw. Verdeckung.
// Geladen wird erst, wenn der Look gewählt ist
const L = { uBaum: baum, uBaumN: baumn, uBlu: bluete, uStrA: strasse, uStrN: strassen, uGraA: gras, uGraN: grasn, uFelA: fels, uFelN: felsn, uMauA: mauer, uMauN: mauern, uPalm: palme, uSanA: sand, uSanN: sandn, uFuji: fuji };
let an = false;
export function natur() {
  if (an) return; an = true;
  for (const k in L) { const im = new Image(); im.onload = () => { const t = new THREE.Texture(im), b = k === 'uBaum' || k === 'uBaumN' || k === 'uBlu' || k === 'uFuji'; if (!b) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = b ? 4 : 8; if (k === 'uPalm') t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.premultiplyAlpha = false; t.needsUpdate = true; NATUR[k].value = t; }; im.src = L[k]; }
}
