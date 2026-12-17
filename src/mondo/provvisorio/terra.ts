// PROVVISORIO: esterno e piano terra (reception). Resta sempre in memoria: è il punto d'arrivo.
import * as THREE from 'three';
import { MAT, scatola, muroConApertura, robottino } from './kit';

export interface PianoTerra { gruppo: THREE.Group; porte: THREE.Object3D[] }

export function costruisciTerra(): PianoTerra {
  const g = new THREE.Group();
  g.name = 'piano-0';
  // terreno e piazza
  const terreno = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), MAT.terreno);
  terreno.rotation.x = -Math.PI / 2; terreno.receiveShadow = true; g.add(terreno);
  g.add(scatola([-14, -0.05, 10], [14, 0.02, 30], MAT.muroScuro, false));

  // reception: pavimento, soffitto, muri, facciata con porta
  g.add(scatola([-10, -0.2, -7], [10, 0, 10], MAT.pavimento, false));
  g.add(scatola([-10.3, 0, -7], [-10, 5, 10], MAT.muro));
  g.add(scatola([10, 0, -7], [10.3, 5, 10], MAT.muro));
  muroConApertura(g, 10, -1.6, 1.6, 3.2, 5, 10.3, 0.3, MAT.vetro);
  muroConApertura(g, -7, -1.1, 1.1, 2.6);
  g.add(scatola([-1.25, 0, -6.84], [-1.1, 2.75, -6.8], MAT.ciano, false));
  g.add(scatola([1.1, 0, -6.84], [1.25, 2.75, -6.8], MAT.ciano, false));
  g.add(scatola([-1.25, 2.6, -6.84], [1.25, 2.75, -6.8], MAT.ciano, false));

  // torre sopra la reception, a gradoni (volume provvisorio)
  g.add(scatola([-10.3, 5, -7], [10.3, 18, 10.3], MAT.muro));
  g.add(scatola([-8.5, 18, -6], [8.5, 28, 9], MAT.muro));
  g.add(scatola([-6.5, 28, -5], [6.5, 34, 8], MAT.muro));
  g.add(scatola([-4.5, 34, -4], [4.5, 38, 6], MAT.muroScuro));
  for (const s of [-1, 1]) g.add(scatola([s * 2 - 0.9, 35.2, 6], [s * 2 + 0.9, 37, 6.2], MAT.ciano, false));
  for (let z = 7; z < 34; z += 3) g.add(scatola([-8.6, z, 9.0], [8.6, z + 0.3, 9.2], MAT.ciano, false));

  // banco e receptionist
  g.add(scatola([-6.2, 0, -2.2], [-1.8, 1.1, -1.4], MAT.muroScuro));
  const r = robottino(-4, 1.75, -2.4); r.rotation.y = 0.35; g.add(r);

  // porte d'ingresso scorrevoli
  const porte: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const p = scatola([0, 0, 0], [1.6, 3.2, 0.08], MAT.porta, false);
    p.matrixAutoUpdate = true;
    p.position.set(s * 0.8, 1.6, 10.2);
    p.userData.chiusa = s * 0.8; p.userData.aperta = s * 2.4;
    g.add(p); porte.push(p);
  }
  return { gruppo: g, porte };
}
