// Alberi e cespugli dell'esterno come sagome incrociate: i modelli Poly Haven (CC0) pesano più di un milione
// di facce l'uno, troppo per il browser. Le sagome sono render di Blender con la stessa luce della piazza.
// Posizioni in public/modelli/esterno/verde.json (calcolate dallo stesso script che ha costruito la piazza).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

interface Verde { alberi: [number, number, number][]; cespugli: [number, number][] }

async function tex(url: string) {
  const t = await new THREE.TextureLoader().loadAsync(url);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// tutte le sagome di un tipo in un'unica geometria: una sola chiamata di disegno per alberi e una per cespugli
function sagome(map: THREE.Texture, w: number, h: number, luce: number, posti: { x: number; y: number; z: number; s: number; r: number }[]): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({ map, alphaTest: 0.45, side: THREE.DoubleSide, color: new THREE.Color(luce, luce, luce) });
  const pezzi: THREE.BufferGeometry[] = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), asse = new THREE.Vector3(0, 1, 0);
  for (const p of posti) {
    for (const r of [0, Math.PI / 2]) {
      const g = new THREE.PlaneGeometry(w, h);
      g.translate(0, h / 2, 0);
      m.compose(new THREE.Vector3(p.x, p.y, p.z), q.setFromAxisAngle(asse, p.r + r), new THREE.Vector3(p.s, p.s, p.s));
      g.applyMatrix4(m);
      pezzi.push(g);
    }
  }
  const mesh = new THREE.Mesh(mergeGeometries(pezzi), mat);
  pezzi.forEach((g) => g.dispose());
  return mesh;
}

export async function caricaVerde(cartella: string): Promise<THREE.Group | null> {
  const g = new THREE.Group();
  g.name = 'verde';
  try {
    const v = (await fetch(`${cartella}/verde.json`).then((r) => r.json())) as Verde;
    const [ta, tc] = await Promise.all([tex(`${cartella}/albero.webp`), tex(`${cartella}/cespuglio.webp`)]);
    g.add(sagome(ta, 5, 5, 0.75, v.alberi.map(([x, z, s]) => ({ x, y: -0.01, z, s, r: (x * 12.9898 + z * 78.233) % Math.PI }))));
    g.add(sagome(tc, 1.3, 1.3, 0.7, v.cespugli.map(([x, z]) => ({ x, y: 0.55, z, s: 1, r: (x * 3.1 + z) % Math.PI }))));
    return g;
  } catch {
    return null;
  }
}
