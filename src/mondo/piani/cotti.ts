// I quattro piani con la luce di Cycles cotta (scene in piani_v2/*.blend sul PC, script in strumenti/).
// Tutti con lo stesso guscio: stanza x -10..10, z -7..10, ascensore nella parete z = -7, vetrate davanti e a destra.
import * as THREE from 'three';
import { caricaCotto } from '../cotto';
import { pavimentoLucido, type Zona } from '../pavimentoLucido';
import { Robottino, type Opzioni } from '../../personaggio/robottino';
import { aggiungiQuadri, type Quadro } from '../quadri';

export type IdPiano = 'soluzioni' | 'partner' | 'tecnologia' | 'casi';

interface Scheda {
  robot: [number, number, number]; // dove sta lo specialista
  opzioni: Opzioni;
  luce: number;                    // colore delle luci vive (piante, acciaio, specialista)
  lucido: number;                  // forza del riflesso sul pavimento
  zone?: Zona[];                   // dove il pavimento non riflette (tappeti)
  quadri?: Quadro[];               // pannelli disegnati nel codice sopra le tele del modello
  neon?: number;                   // tetto delle luci vive se il piano ne ha tante (Tecnologia)
}


// Galleria dei casi: tele del modello Blender (casi_v2.blend, cornice_*), contenuti dal sito in produzione.
const SX = Math.PI / 2, DX = -Math.PI / 2;
const QUADRI_CASI: Quadro[] = [
  { pos: [-2.965, 1.9, 0.8], rotY: SX, w: 2.3, h: 1.7, occhiello: 'Caso · software house', titolo: 'BOSS: GoAgent dentro GoWeb', testo: "L'agente AI di BOSS risponde e prenota nell'agenda dei saloni.", cifra: '1.500+', nota: 'saloni a cui è offerto' },
  { pos: [2.965, 1.9, 0.8], rotY: DX, w: 2.3, h: 1.7, occhiello: 'Caso · su misura', titolo: 'Gruppo Colzani', testo: 'Ogni lead contattato in pochi secondi su WhatsApp e al telefono, qualificato e messo in calendario.' },
  { pos: [-2.965, 1.9, 5.0], rotY: SX, w: 2.3, h: 1.7, occhiello: 'Caso · prodotto Odyra', titolo: 'HAKO', testo: 'Ogni pacco in portineria registrato, ogni condomino avvisato subito.' },
  { pos: [2.965, 1.9, 5.0], rotY: DX, w: 2.3, h: 1.7, occhiello: 'Il prossimo', titolo: 'Il vostro gestionale', testo: 'Un adapter e una configurazione, non un progetto da rifare.' },
  { pos: [-9.93, 2.0, 6.5], rotY: SX, w: 2.6, h: 1.8, occhiello: 'In produzione', titolo: '10.000+ chiamate', testo: 'gestite dagli agenti Odyra.' },
  { pos: [-9.93, 2.0, 2.0], rotY: SX, w: 2.6, h: 1.8, occhiello: 'In produzione', titolo: '7.000+ conversazioni', testo: 'su WhatsApp, con conferme e promemoria.' },
  { pos: [-9.93, 2.0, -2.5], rotY: SX, w: 2.6, h: 1.8, occhiello: 'In produzione', titolo: '84.000 € in agenda', testo: 'di servizi prenotati, a prezzo di listino.' },
];

const SCHEDE: Record<IdPiano, Scheda> = {
  soluzioni: { robot: [1.9, 1.45, 1.9], opzioni: { cuffie: false, orbita: true }, luce: 0xfff0e0, lucido: 0.3, zone: [{ x: -4.5, z: 7.6, r: 2.6 }] },
  partner: { robot: [-0.8, 1.5, 1.4], opzioni: { cuffie: false }, luce: 0xffd9b0, lucido: 0.35, zone: [{ x: 5.8, z: 6.3, r: 3.0 }] },
  tecnologia: { robot: [0.2, 1.5, 1.8], opzioni: { cuffie: false, aureola: true }, luce: 0xe6f0ff, lucido: 0.25, neon: 0.4 },
  casi: { robot: [1.4, 1.5, 2.0], opzioni: { cuffie: false }, luce: 0xffe8d0, lucido: 0.4, quadri: QUADRI_CASI },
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
  g.add(pavimentoLucido(20, 17, new THREE.Vector3(0, 0.004, 1.5), s.lucido, s.zone ?? []));
  return g;
}
