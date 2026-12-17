// La reception vera: modello di Blender (public/modelli/reception.glb) più le luci della stanza.
// Le luci sono poche e senza ombre: tre punti caldi dal soffitto e un riflesso ciano sul banco.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { pavimentoLucido } from './pavimentoLucido';
import { caricaLuce, applicaLuce } from './luceCotta';

// acciaio spazzolato: metallo pieno, ruvidità media, così riflette le luci a strisce morbide
const acciaio = new THREE.MeshStandardMaterial({ name: 'acciaio', color: 0xc4cad3, metalness: 1, roughness: 0.3, envMapIntensity: 0.55 });
// lo schermo sulla parete destra: acceso appena, non una lastra luminosa
const schermoSpento = new THREE.MeshStandardMaterial({ name: 'schermo_spento', color: 0x0a1626, emissive: 0x1b5f86, emissiveIntensity: 0.35, roughness: 0.1, metalness: 0.2 });
const listelli = new THREE.MeshStandardMaterial({ name: 'listelli_blu', color: 0x172741, metalness: 0.2, roughness: 0.5 });

export async function caricaReception(): Promise<THREE.Object3D> {
  const g = new THREE.Group();
  g.name = 'reception';
  const [gltf, luce] = await Promise.all([
    new GLTFLoader().loadAsync('/modelli/reception.glb'),
    caricaLuce('/modelli/luce_reception.webp'),
  ]);
  const scena = gltf.scene;
  // luce cotta in Blender su pareti, pavimento, soffitto e boiserie (vedi luceCotta.ts)
  applicaLuce(scena, luce, { pareti: 0x151c28, pavimento: 0x2b3039, soffitto: 0x0b1322, boiserie: 0x08111f });
  scena.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.receiveShadow = true;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const mat of mats as THREE.MeshStandardMaterial[]) {
      if (mat.name === 'vetro_facciata') {
        mat.transparent = true; mat.opacity = 0.22; mat.depthWrite = false;
        mat.roughness = 0.05; mat.envMapIntensity = 1.5;
      }
      // palette dei concept di Riccardo (17/12): blu notte, acciaio, linee ciano
      if (mat.name === 'pareti') { mat.color.set(0x111d31); mat.roughness = 0.6; mat.metalness = 0.1; }
      if (mat.name === 'soffitto') { mat.color.set(0x0b1322); mat.roughness = 0.85; }
      if (mat.name === 'boiserie') { mat.color.set(0x08111f); mat.roughness = 0.14; mat.metalness = 0.4; }
      if (mat.name === 'pavimento') { mat.color.set(0x2b3039); mat.roughness = 0.22; mat.metalness = 0; mat.envMapIntensity = 0.7; }
      if (mat.name === 'luce_ciano') { mat.emissive.set(0x5ccbf0); mat.emissiveIntensity = 1.6; }
      if (mat.name === 'luce_calda') { mat.emissive.set(0xffd9a8); mat.emissiveIntensity = 1.1; }
      if (mat.name === 'luce_bianca') { mat.emissive.set(0xeaf4ff); mat.emissiveIntensity = 0.4; }
    }
    // colonne e listelli: materiali propri (nel modello sono condivisi con banco e mobili in legno)
    if (m.name === 'colonne') m.material = acciaio;
    if (m.name === 'schermo_luce') m.material = schermoSpento;
    if (m.name === 'listelli') m.material = listelli;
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
  // pavimento lucido (stanza x -10..10, z -7..10), tranne sul tappeto tondo del salottino
  const lucido = pavimentoLucido(20, 17, new THREE.Vector3(0, 0.004, 1.5), 0.4, [{ x: 6.6, z: 4.0, r: 2.7 }]);
  g.add(lucido);
  return g;
}
