// Cabina dell'ascensore: resta ferma nel mondo. Mentre le porte sono chiuse si cambia il piano intorno.
import * as THREE from 'three';
import { MAT, scatola } from './provvisorio/kit';

export class Ascensore {
  readonly gruppo = new THREE.Group();
  readonly porte: THREE.Object3D[] = [];
  private luce: THREE.PointLight;

  constructor() {
    const g = this.gruppo;
    g.name = 'ascensore';
    g.add(scatola([-1.3, -0.2, -10.2], [1.3, 0, -7.0], MAT.muroScuro, false));
    g.add(scatola([-1.3, 2.6, -10.2], [1.3, 2.8, -7.0], MAT.soffitto, false));
    g.add(scatola([-1.3, 0, -10.2], [-1.1, 2.6, -7.0], MAT.porta));
    g.add(scatola([1.1, 0, -10.2], [1.3, 2.6, -7.0], MAT.porta));
    g.add(scatola([-1.1, 0, -10.2], [1.1, 2.6, -10.0], MAT.porta));
    g.add(scatola([-0.9, 2.55, -9.6], [0.9, 2.6, -7.6], MAT.ciano, false));
    for (const s of [-1, 1]) {
      const p = scatola([0, 0, 0], [1.1, 2.6, 0.06], MAT.porta, false);
      p.matrixAutoUpdate = true;
      p.position.set(s * 0.55, 1.3, -7.05);
      p.userData.chiusa = s * 0.55; p.userData.aperta = s * 1.65;
      g.add(p); this.porte.push(p);
    }
    this.luce = new THREE.PointLight(0xdff6ff, 6, 6, 2);
    this.luce.position.set(0, 2.3, -8.6);
    g.add(this.luce);
    this.imposta(1);
  }

  // 0 = chiuse, 1 = aperte
  imposta(t: number) {
    for (const p of this.porte) p.position.x = THREE.MathUtils.lerp(p.userData.chiusa, p.userData.aperta, t);
  }
}

export function impostaPorte(porte: THREE.Object3D[], t: number) {
  for (const p of porte) p.position.x = THREE.MathUtils.lerp(p.userData.chiusa, p.userData.aperta, t);
}
