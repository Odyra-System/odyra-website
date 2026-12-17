// Piano 2, experience room: palco tondo, anello di luce, schermo con l'onda della voce. Caricato solo quando serve.
import * as THREE from 'three';
import { caricaPiano, luci } from './comune';
import { Robottino } from '../../personaggio/robottino';

export async function costruisci(renderer: THREE.WebGLRenderer): Promise<THREE.Group> {
  const [{ gruppo }, robot] = await Promise.all([
    caricaPiano('/modelli/piano2.glb', 'piano-2', 'voce', {
      luce: '/modelli/luce_piano2.webp',
      colori: { pareti_scure: 0x0c121c, pavimento_scuro: 0x1f232a, soffitto_scuro_p2: 0x080d16 },
      lucido: 0.5,
    }),
    Robottino.crea(renderer, 0.65, { cuffie: false, orbita: true }),
  ]);
  robot.gruppo.position.set(0, 1.75, 6.5);
  gruppo.add(robot.gruppo);
  // un faro dall'alto sul palco, il resto in penombra
  const faro = new THREE.SpotLight(0xeaf4ff, 12, 14, Math.PI / 7, 0.6, 1.5);
  faro.position.set(0, 5.8, 4.5); faro.target.position.set(0, 0.4, 6.5);
  gruppo.add(faro, faro.target);
  luci(gruppo, [[-6, 5.5, 0], [6, 5.5, 0]], 0x5ccbf0, 2);
  return gruppo;
}
