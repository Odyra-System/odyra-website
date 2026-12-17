// La reception fotorealistica: la stessa scena dei render in Cycles (materiali Poly Haven, mobili veri),
// con tutta la luce calcolata in Blender e "cotta" nelle texture.
// Pavimento, pareti e arredi sono materiali senza luce (MeshBasicMaterial): la texture è già il colore finale.
// Nelle texture la luce è divisa per FATTORE (per stare in 8 bit); qui si rimoltiplica e ci pensa il tone mapping.
// Restano "vivi" solo vetro, acciaio, piante e luci: hanno riflessi o trasparenze che cambiano con il punto di vista.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { pavimentoLucido } from './pavimentoLucido';

// texture cotta e fattore con cui è stata divisa la luce (vedi lo script di Blender)
const COTTI: Record<string, { url: string; fattore: number }> = {
  RT_pav: { url: '/modelli/cotto_pav.webp', fattore: 0.15 },
  RT_guscio: { url: '/modelli/cotto_guscio.webp', fattore: 2 },
  RT_arredi: { url: '/modelli/cotto_arredi.webp', fattore: 2 },
};

async function caricaCotta(url: string) {
  const t = await new THREE.TextureLoader().loadAsync(url);
  t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

const acciaio = new THREE.MeshStandardMaterial({ name: 'acciaio', color: 0xc4cad3, metalness: 1, roughness: 0.28, envMapIntensity: 0.6 });

export async function caricaReceptionCotta(): Promise<THREE.Object3D> {
  const g = new THREE.Group();
  g.name = 'reception';
  const nomi = Object.keys(COTTI);
  const [gltf, ...mappe] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/modelli/reception_rt.glb'), // geometria compressa con meshopt
    ...nomi.map((n) => caricaCotta(COTTI[n].url)),
  ]);
  const scena = gltf.scene;
  scena.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const i = nomi.findIndex((n) => m.name.startsWith(n));
    if (i >= 0) {
      const f = COTTI[nomi[i]].fattore;
      (m.material as THREE.Material).dispose();
      m.material = new THREE.MeshBasicMaterial({ name: nomi[i] + '_cotto', map: mappe[i], color: new THREE.Color(f, f, f) });
      return;
    }
    const mats = (Array.isArray(m.material) ? m.material : [m.material]) as THREE.MeshStandardMaterial[];
    for (const mat of mats) {
      if (mat.name === 'vetro_facciata') {
        mat.transparent = true; mat.opacity = 0.18; mat.depthWrite = false; mat.roughness = 0.05; mat.envMapIntensity = 1.4;
      }
      if (mat.name.startsWith('pachira') || mat.name.startsWith('potted')) {
        mat.alphaTest = 0.5; mat.transparent = false; mat.side = THREE.DoubleSide; mat.envMapIntensity = 0.4;
      }
    }
    if (m.name.startsWith('RT_acciaio')) m.material = acciaio;
  });
  g.add(scena);
  // piante e acciaio sono vivi: due luci calde morbide come quelle della scena di Blender
  for (const [x, z] of [[-5, 1], [5, 1], [0, -4]] as const) {
    const l = new THREE.PointLight(0xffe2c0, 2.2, 13, 2);
    l.position.set(x, 3.6, z);
    g.add(l);
  }
  // riflesso del pavimento in marmo (solo sui dispositivi forti), tranne sul tappeto del salottino
  g.add(pavimentoLucido(20, 17, new THREE.Vector3(0, 0.004, 1.5), 0.3, [{ x: 7.65, z: 6.75, r: 2.4 }]));
  return g;
}
