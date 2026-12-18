// La reception fotorealistica (luce di Cycles cotta, vedi cotto.ts) più le luci vive per piante e acciaio.
import * as THREE from 'three';
import { caricaCotto } from './cotto';
import { pavimentoLucido } from './pavimentoLucido';

export async function caricaReceptionCotta(): Promise<THREE.Object3D> {
  const g = await caricaCotto('/modelli/reception', 'reception');
  for (const [x, z] of [[-5, 1], [5, 1], [0, -4]] as const) {
    const l = new THREE.PointLight(0xffe2c0, 2.2, 13, 2);
    l.position.set(x, 3.6, z);
    g.add(l);
  }
  // riflesso del pavimento (solo sui dispositivi forti), tranne sul tappeto del salottino
  g.add(pavimentoLucido(20, 17, new THREE.Vector3(0, 0.004, 1.5), 0.3, [{ x: 7.65, z: 6.75, r: 2.4 }]));
  return g;
}
