// Alberi e cespugli dell'esterno come sagome incrociate: i modelli Poly Haven (CC0) pesano più di un milione
// di facce l'uno, troppo per il browser. Le sagome sono render di Blender con la stessa luce della piazza.
// Posizioni in public/modelli/esterno/verde.json (calcolate dallo stesso script che ha costruito la piazza).
import * as THREE from 'three';

interface Verde { alberi: [number, number, number][]; cespugli: [number, number][] }

async function tex(url: string) {
  const t = await new THREE.TextureLoader().loadAsync(url);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function sagoma(map: THREE.Texture, w: number, h: number, luce: number): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ map, alphaTest: 0.45, side: THREE.DoubleSide, color: new THREE.Color(luce, luce, luce) });
  const geo = new THREE.PlaneGeometry(w, h);
  geo.translate(0, h / 2, 0);
  for (const r of [0, Math.PI / 2]) {
    const m = new THREE.Mesh(geo, mat);
    m.rotation.y = r;
    g.add(m);
  }
  return g;
}

export async function caricaVerde(cartella: string): Promise<THREE.Group | null> {
  const g = new THREE.Group();
  g.name = 'verde';
  try {
    const v = (await fetch(`${cartella}/verde.json`).then((r) => r.json())) as Verde;
    const [ta, tc] = await Promise.all([tex(`${cartella}/albero.webp`), tex(`${cartella}/cespuglio.webp`)]);
    const base = sagoma(ta, 5, 5, 0.75);
    for (const [x, z, s] of v.alberi) {
      const a = base.clone();
      a.position.set(x, -0.01, z);
      a.scale.setScalar(s);
      a.rotation.y = (x * 12.9898 + z * 78.233) % Math.PI; // ogni albero girato a caso, ma sempre uguale
      g.add(a);
    }
    const cb = sagoma(tc, 1.3, 1.3, 0.7);
    for (const [x, z] of v.cespugli) {
      const c = cb.clone();
      c.position.set(x, 0.55, z);
      c.rotation.y = (x * 3.1 + z) % Math.PI;
      g.add(c);
    }
    return g;
  } catch {
    return null;
  }
}
