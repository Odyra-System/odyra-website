// PROVVISORIO: piano 1, tecnologia. Caricato solo quando serve.
import * as THREE from 'three';
import { MAT, scatola, guscioStanza, robottino } from './kit';

export function costruisci(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'piano-1';
  guscioStanza(g);
  g.add(scatola([-10, 0, 9.7], [10, 5, 10], MAT.vetro));
  for (let x = -6; x <= 6; x += 4)
    for (let z = -2; z <= 8; z += 5) g.add(scatola([x - 0.25, 0, z - 0.25], [x + 0.25, 5, z + 0.25], MAT.muroScuro));
  // "schermi" della tecnologia
  for (let i = 0; i < 5; i++) g.add(scatola([-6 + i * 3, 1.2, 9.4], [-4 + i * 3, 3.2, 9.6], MAT.ciano, false));
  const r = robottino(2.5, 1.5, 6); r.rotation.y = Math.PI; g.add(r);
  return g;
}
