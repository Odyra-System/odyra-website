// Stanze con la luce di Cycles "cotta": stessa scena dei render fotorealistici, nel 3D vivo.
// Ogni stanza è una cartella public/modelli/<stanza>/ con:
//   scena.glb (geometria compressa meshopt), pav.webp, guscio.webp, arredi.webp (luce cotta), fattori.json.
// Pavimento, pareti e arredi sono materiali senza luce: la texture è già il colore finale.
// In 8 bit la luce è divisa per un fattore (fattori.json); qui si rimoltiplica e ci pensa il tone mapping.
// Restano vivi vetro, acciaio, piante e luci: hanno riflessi o trasparenze che cambiano col punto di vista.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

// luminosità massima delle luci vive (emissive); sopra 1 il bagliore le fa esplodere
export const NEON = 0.6;

const COTTI = ['pav', 'guscio', 'arredi'] as const;
const acciaio = new THREE.MeshStandardMaterial({ name: 'acciaio', color: 0xc4cad3, metalness: 1, roughness: 0.28, envMapIntensity: 0.6 });

// la decompressione della geometria in due worker, non sul filo principale (niente scatti camminando)
MeshoptDecoder.useWorkers?.(2);

// Gli atlanti (fino a 4096 px) si decodificano fuori dal filo principale con createImageBitmap:
// con TextureLoader la decodifica avveniva al primo caricamento sulla GPU, fino a 300 ms fermi (misura 19/12).
async function caricaTexture(url: string) {
  let t: THREE.Texture;
  if (typeof createImageBitmap === 'function') {
    const loader = new THREE.ImageBitmapLoader();
    loader.setOptions({ imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    loader.setCrossOrigin('anonymous');
    t = new THREE.Texture(await loader.loadAsync(url));
    t.needsUpdate = true;
  } else {
    t = await new THREE.TextureLoader().loadAsync(url);
  }
  t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export async function caricaCotto(cartella: string, nome: string, neon = NEON): Promise<THREE.Group> {
  const g = new THREE.Group();
  g.name = nome;
  // fattori.json dice anche quali atlanti esistono (l'esterno, per esempio, non ha pareti)
  const fattori = await fetch(`${cartella}/fattori.json`).then((r) => r.json() as Promise<Record<string, number>>);
  const [gltf, ...mappe] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${cartella}/scena.glb`),
    ...COTTI.map((n) => (n in fattori ? caricaTexture(`${cartella}/${n}.webp`) : Promise.resolve(null))),
  ]);
  gltf.scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const i = COTTI.findIndex((n) => m.name.startsWith('RT_' + n));
    if (i >= 0 && mappe[i]) {
      const f = fattori[COTTI[i]] ?? 1;
      (m.material as THREE.Material).dispose();
      m.material = new THREE.MeshBasicMaterial({ name: COTTI[i] + '_cotto', map: mappe[i]!, color: new THREE.Color(f, f, f) });
      return;
    }
    const mats = (Array.isArray(m.material) ? m.material : [m.material]) as THREE.MeshStandardMaterial[];
    for (const mat of mats) {
      if (mat.name === 'vetro_facciata') {
        mat.transparent = true; mat.opacity = 0.16; mat.depthWrite = false; mat.roughness = 0.05; mat.envMapIntensity = 1.4;
      }
      if (/pachira|potted|calathea|anthurium|tree|shrub|leaves|leaf|bark|jacaranda/.test(mat.name)) {
        mat.alphaTest = 0.5; mat.transparent = false; mat.side = THREE.DoubleSide; mat.envMapIntensity = 0.4;
      }
    }
    if (m.name.startsWith('RT_luci')) {
      // neon e strisce LED: in Blender servono forti per illuminare, qui basta che si leggano (Riccardo 18/12: troppo forti)
      for (const mat of mats) if (mat.emissive) {
        mat.emissiveIntensity = Math.min(mat.emissiveIntensity, neon);
        mat.color.setScalar(0.04); // il colore lo dà solo la luce: niente bianco pieno sotto i faretti
        mat.envMapIntensity = 0;
      }
    }
    if (m.name.startsWith('RT_acciaio')) m.material = acciaio;
  });
  g.add(gltf.scene);
  return g;
}
