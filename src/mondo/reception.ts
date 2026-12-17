// La reception vera: modello di Blender (public/modelli/reception.glb) più le luci della stanza.
// Le luci sono poche e senza ombre: tre punti caldi dal soffitto e un riflesso ciano sul banco.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export async function caricaReception(): Promise<THREE.Object3D> {
  const g = new THREE.Group();
  g.name = 'reception';
  const scena = (await new GLTFLoader().loadAsync('/modelli/reception.glb')).scene;
  scena.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.receiveShadow = true;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const mat of mats as THREE.MeshStandardMaterial[]) {
      if (mat.name === 'vetro_facciata') {
        mat.transparent = true; mat.opacity = 0.28; mat.depthWrite = false;
        mat.roughness = 0.05; mat.envMapIntensity = 2;
      }
      if (mat.name === 'luce_ciano') { mat.emissive.set(0x5ccbf0); mat.emissiveIntensity = 1.1; }
      if (mat.name === 'luce_calda') { mat.emissive.set(0xffd9a8); mat.emissiveIntensity = 1.1; }
      if (mat.name === 'luce_bianca') { mat.emissive.set(0xeaf4ff); mat.emissiveIntensity = 0.4; }
      if (mat.name === 'pavimento') { mat.roughness = 0.25; mat.envMapIntensity = 1.2; }
    }
    if (['banco', 'colonne', 'divani', 'vasi', 'piante', 'tavolo'].includes(m.name)) m.castShadow = true;
  });
  g.add(scena);
  for (const [x, z] of [[-5, 1], [5, 1], [0, -4]] as const) {
    const l = new THREE.PointLight(0xffe9d0, 2.6, 12, 2);
    l.position.set(x, 3.6, z);
    g.add(l);
  }
  const banco = new THREE.PointLight(0x5ccbf0, 2.2, 5, 2);
  banco.position.set(-4, 2.6, -1.2);
  g.add(banco);
  return g;
}
