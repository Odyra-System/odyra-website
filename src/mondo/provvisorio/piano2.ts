// PROVVISORIO: piano 2, experience room. Caricato solo quando serve.
import * as THREE from 'three';
import { MAT, scatola, guscioStanza, robottino } from './kit';

export function costruisci(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'piano-2';
  guscioStanza(g, 6);
  g.add(scatola([-10, 0, 9.7], [10, 6, 10], MAT.muroScuro));
  const palco = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.4, 48), MAT.muroScuro);
  palco.position.set(0, 0.2, 6.5); palco.receiveShadow = true; g.add(palco);
  const anello = new THREE.Mesh(new THREE.TorusGeometry(3.3, 0.05, 8, 96), MAT.ciano);
  anello.rotation.x = Math.PI / 2; anello.position.set(0, 0.42, 6.5); g.add(anello);
  const r = robottino(0, 1.6, 6.5, 0.6); r.rotation.y = Math.PI; g.add(r);
  return g;
}
