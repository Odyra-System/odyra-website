// L'edificio vero (D2 con il logo): modello di Blender, public/modelli/edificio.glb.
// Le finestre accese non sono nel modello: una piccola texture disegnata qui, così il file resta leggero
// e si possono cambiare (più o meno luci, colore) senza tornare in Blender.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

function texturaFinestre() {
  const c = document.createElement('canvas');
  c.width = 2; c.height = 9; // 2 vetri per feritoia, 9 piani
  const g = c.getContext('2d')!;
  g.fillStyle = '#000'; g.fillRect(0, 0, 2, 9);
  let seme = 7;
  const caso = () => ((seme = (seme * 16807) % 2147483647) / 2147483647);
  for (let y = 0; y < 9; y++) for (let x = 0; x < 2; x++) {
    const r = caso();
    if (r < 0.45) { g.fillStyle = r < 0.12 ? '#5CCBF0' : '#F3E3CC'; g.fillRect(x, y, 1, 1); }
  }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.flipY = false;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

const SCALA_LOGO = 0.28;

export async function caricaEdificio(): Promise<THREE.Object3D> {
  const g = (await new GLTFLoader().loadAsync('/modelli/edificio.glb')).scene;
  g.name = 'edificio';
  const finestre = texturaFinestre();
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const mat = m.material as THREE.MeshStandardMaterial;
    m.castShadow = m.name !== 'finestre' && m.name !== 'logo';
    m.receiveShadow = true;
    if (mat.name === 'finestre') {
      mat.emissive.set(0xffffff); mat.emissiveMap = finestre; mat.emissiveIntensity = 0.9;
      mat.roughness = 0.15; mat.metalness = 0.2;
      // ogni lato con un disegno diverso: si sposta la texture in base alla posizione
      finestre.repeat.set(1, 1);
    }
    if (mat.name === 'logo_luce') { mat.emissive.set(0x5ccbf0); mat.emissiveIntensity = 0.75; }
    if (mat.name === 'testa_vetro') { mat.color.set(0x0c2650); mat.roughness = 0.12; mat.metalness = 0.6; }
  });
  // Il logo in cima (testa + insegna) è ridotto qui, attorno alla sua base sul tetto,
  // così resta proporzionato alla torre senza rifare il modello (richiesta di Riccardo, 17/12).
  const perno = new THREE.Vector3(0, 40, 10);
  for (const nome of ['logo', 'testa']) {
    const o = g.getObjectByName(nome);
    if (!o) continue;
    o.position.sub(perno).multiplyScalar(SCALA_LOGO).add(perno);
    o.scale.multiplyScalar(SCALA_LOGO);
  }
  return g;
}
