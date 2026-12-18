// I quattro piani con la luce di Cycles cotta (scene in piani_v2/*.blend sul PC, script in strumenti/).
// Tutti con lo stesso guscio: stanza x -10..10, z -7..10, ascensore nella parete z = -7, vetrate davanti e a destra.
import * as THREE from 'three';
import { caricaCotto } from '../cotto';
import { pavimentoLucido, type Zona } from '../pavimentoLucido';
import { Robottino, type Opzioni } from '../../personaggio/robottino';

export type IdPiano = 'soluzioni' | 'partner' | 'tecnologia' | 'casi';

interface Scheda {
  robot: [number, number, number]; // dove sta lo specialista
  opzioni: Opzioni;
  luce: number;                    // colore delle luci vive (piante, acciaio, specialista)
  lucido: number;                  // forza del riflesso sul pavimento
  zone?: Zona[];                   // dove il pavimento non riflette (tappeti)
}

const SCHEDE: Record<IdPiano, Scheda> = {
  soluzioni: { robot: [1.9, 1.45, 1.9], opzioni: { cuffie: false, orbita: true }, luce: 0xfff0e0, lucido: 0.3, zone: [{ x: -4.5, z: 7.6, r: 2.6 }] },
  partner: { robot: [-4.6, 1.5, -1.3], opzioni: { cuffie: false }, luce: 0xffd9b0, lucido: 0.35, zone: [{ x: 5.8, z: 6.3, r: 3.0 }] },
  tecnologia: { robot: [0.2, 1.5, 1.8], opzioni: { cuffie: false, aureola: true }, luce: 0xe6f0ff, lucido: 0.25 },
  casi: { robot: [1.4, 1.5, 2.0], opzioni: { cuffie: false }, luce: 0xffe8d0, lucido: 0.4 },
};

export async function costruisci(renderer: THREE.WebGLRenderer, id: IdPiano): Promise<THREE.Group> {
  const s = SCHEDE[id];
  const [g, robot] = await Promise.all([
    caricaCotto(`/modelli/${id}`, 'piano-' + id),
    Robottino.crea(renderer, 0.5, s.opzioni),
  ]);
  robot.gruppo.position.set(...s.robot);
  g.add(robot.gruppo);
  for (const [x, z] of [[-5, 0], [5, 0], [0, 6]] as const) {
    const l = new THREE.PointLight(s.luce, 2.0, 13, 2);
    l.position.set(x, 3.8, z);
    g.add(l);
  }
  g.add(pavimentoLucido(20, 17, new THREE.Vector3(0, 0.004, 1.5), s.lucido, s.zone ?? []));
  return g;
}
