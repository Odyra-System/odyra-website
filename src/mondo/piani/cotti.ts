// I quattro piani con la luce di Cycles cotta (scene in piani_v2/*.blend sul PC, script in strumenti/).
// Tutti con lo stesso guscio: stanza x -10..10, z -7..10, ascensore nella parete z = -7, vetrate davanti e a destra.
import * as THREE from 'three';
import { caricaCotto } from '../cotto';
import { pavimentoLucido, type Zona } from '../pavimentoLucido';
import { Robottino, type Opzioni } from '../../personaggio/robottino';
import { aggiungiQuadri, type Quadro } from '../quadri';
import { aggiungiSchermo, type Schermo } from '../schermo';

export type IdPiano = 'soluzioni' | 'partner' | 'tecnologia' | 'casi';

interface Scheda {
  robot: [number, number, number]; // dove sta lo specialista
  opzioni: Opzioni;
  luce: number;                    // colore delle luci vive (piante, acciaio, specialista)
  lucido: number;                  // forza del riflesso sul pavimento
  zone?: Zona[];                   // dove il pavimento non riflette (tappeti)
  quadri?: Quadro[];               // pannelli disegnati nel codice sopra le tele del modello
  schermo?: Schermo;               // schermo a parete con l'anteprima del video del piano
  neon?: number;                   // tetto delle luci vive se il piano ne ha tante (Tecnologia)
}


// Galleria dei casi: tele del modello Blender (casi_v2.blend, cornice_*), con i loghi dei partner (scelta di Riccardo 18/12).
const SX = Math.PI / 2, DX = -Math.PI / 2;
const QUADRI_CASI: Quadro[] = [
  { pos: [-2.965, 1.9, 0.8], rotY: SX, w: 2.3, h: 1.7, logo: '/loghi/partner-boss.webp', sfondo: '#c7a7f6' },
  { pos: [2.965, 1.9, 0.8], rotY: DX, w: 2.3, h: 1.7, logo: '/loghi/partner-beesmart.webp' },
  { pos: [-2.965, 1.9, 5.0], rotY: SX, w: 2.3, h: 1.7, logo: '/loghi/partner-primo.webp' },
  { pos: [2.965, 1.9, 5.0], rotY: DX, w: 2.3, h: 1.7, logo: '', sfondo: '#05070c' },
];

const SCHEDE: Record<IdPiano, Scheda> = {
  soluzioni: { robot: [1.9, 1.45, 1.9], opzioni: { cuffie: false, orbita: true }, luce: 0xfff0e0, lucido: 0.3, zone: [{ x: -4.5, z: 7.6, r: 2.6 }],
    schermo: { pos: [-9.7, 2.2, 7.4], rotY: SX, w: 2.8, anteprima: '/video/spot/soluzioni-anteprima.mp4', poster: '/video/spot/soluzioni-poster.webp', piano: 'soluzioni' } },
  partner: { robot: [-0.8, 1.5, 1.4], opzioni: { cuffie: false }, luce: 0xffd9b0, lucido: 0.35, zone: [{ x: 5.8, z: 6.3, r: 3.0 }],
    schermo: { pos: [-9.7, 2.05, 2.75], rotY: SX, w: 4.5, anteprima: '/video/spot/partner-anteprima.mp4', poster: '/video/spot/partner-poster.webp', piano: 'partner' } },
  tecnologia: { robot: [0.2, 1.5, 1.8], opzioni: { cuffie: false, aureola: true }, luce: 0xe6f0ff, lucido: 0.25, neon: 0.4 },
  casi: { robot: [1.4, 1.5, 2.0], opzioni: { cuffie: false }, luce: 0xffe8d0, lucido: 0.4, quadri: QUADRI_CASI,
    schermo: { pos: [2.965, 1.9, 5.0], rotY: DX, w: 2.6, anteprima: '/video/spot/casi-anteprima.mp4', poster: '/video/spot/casi-poster.webp', piano: 'casi' } },
};

export async function costruisci(renderer: THREE.WebGLRenderer, id: IdPiano): Promise<THREE.Group> {
  const s = SCHEDE[id];
  const [g, robot] = await Promise.all([
    caricaCotto(`/modelli/${id}`, 'piano-' + id, s.neon),
    Robottino.crea(renderer, 0.5, s.opzioni),
  ]);
  robot.gruppo.position.set(...s.robot);
  g.add(robot.gruppo);
  for (const [x, z] of [[-5, 0], [5, 0], [0, 6]] as const) {
    const l = new THREE.PointLight(s.luce, 2.0, 13, 2);
    l.position.set(x, 3.8, z);
    g.add(l);
  }
  if (s.quadri) await aggiungiQuadri(g, s.quadri);
  if (s.schermo) aggiungiSchermo(g, s.schermo);
  g.add(pavimentoLucido(20, 17, new THREE.Vector3(0, 0.004, 1.5), s.lucido, s.zone ?? []));
  return g;
}
