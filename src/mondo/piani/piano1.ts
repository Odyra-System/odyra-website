// Piano 1, tecnologia: muro di dati, tavolo con il logo sospeso, armadi server. Caricato solo quando serve.
import * as THREE from 'three';
import { caricaPiano, luci } from './comune';
import { Robottino } from '../../personaggio/robottino';
import { registra } from '../../core/animati';

export async function costruisci(renderer: THREE.WebGLRenderer): Promise<THREE.Group> {
  const [{ gruppo, scena }, robot] = await Promise.all([
    caricaPiano('/modelli/piano1.glb', 'piano-1', 'rete', {
      luce: '/modelli/luce_piano1.webp',
      colori: { pareti: 0x151c28, pavimento: 0x2b3039, soffitto_scuro: 0x0b1322 },
      lucido: 0.4, zone: [{ x: -5.5, z: 7.0, r: 2.4 }], // niente riflesso sul tappeto del salottino
    }),
    Robottino.crea(renderer, 0.5, { cuffie: false, aureola: true }),
  ]);
  // il logo sopra il tavolo gira piano
  const logo = scena.getObjectByName('logo_olo');
  if (logo) {
    const perno = new THREE.Group();
    perno.position.set(0, 1.9, 3);
    logo.position.sub(perno.position);
    logo.parent!.add(perno); perno.add(logo);
    registra(perno, (dt) => { perno.rotation.y += dt * 0.5; });
  }
  robot.gruppo.position.set(-2.0, 1.55, 5.0);
  gruppo.add(robot.gruppo);
  luci(gruppo, [[-4, 4.5, 2], [4, 4.5, 2], [0, 4.5, -4]]);
  const ciano = new THREE.PointLight(0x5ccbf0, 2.5, 7, 2); ciano.position.set(0, 2.2, 3); gruppo.add(ciano);
  return gruppo;
}
