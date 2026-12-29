import form from './cars/haus.bin';
import bild from './cars/haus.webp';
import tform from './cars/tank.bin';
import tbild from './cars/tank.webp';
import turm from './cars/turm.webp';
import { load } from './houses.js';
export { turm };
load(form, bild); load(tform, tbild, 'tank');
