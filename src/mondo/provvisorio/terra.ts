// PROVVISORIO: esterno e piano terra (reception). Resta sempre in memoria: è il punto d'arrivo.
import * as THREE from 'three';
import { MAT, scatola } from './kit';

export interface PianoTerra { gruppo: THREE.Group; porte: THREE.Object3D[] }

export function costruisciTerra(): PianoTerra {
  const g = new THREE.Group();
  g.name = 'piano-0';
  // terreno e piazza
  const terreno = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), MAT.terreno);
  terreno.name = 'terreno'; terreno.rotation.x = -Math.PI / 2; terreno.receiveShadow = true; g.add(terreno);
  const striscia = scatola([-14, -0.05, 10], [14, 0.02, 30], MAT.muroScuro, false);
  striscia.name = 'terreno-striscia'; g.add(striscia);

  // la reception (pavimento, pareti, vetrata, banco, arredi) è il modello vero: src/mondo/reception.ts
  // la cornice dell'ascensore è nel modello dell'ascensore (src/mondo/ascensore.ts)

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
