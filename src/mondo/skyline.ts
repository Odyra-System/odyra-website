// Skyline di Milano: due panorami (generati da Riccardo con l'AI, cielo tolto) su archi di cilindro
// lontani che seguono la telecamera, come il cielo. A (Duomo, Porta Nuova) dietro il palazzo visto
// da fuori; B (CityLife) davanti alle vetrate, visto da dentro. Nessun modello 3D: due immagini leggere.
import * as THREE from 'three';

const RAGGIO = 260;

interface Arco { url: string; centro: number; ampiezza: number } // angoli in gradi, 0 = verso +z

async function arco(a: Arco, luminosita: number): Promise<THREE.Mesh> {
  const tex = await new THREE.TextureLoader().loadAsync(a.url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const ampiezza = THREE.MathUtils.degToRad(a.ampiezza);
  const lunghezza = RAGGIO * ampiezza;
  const altezza = lunghezza * (tex.image.height / tex.image.width);
  const inizio = THREE.MathUtils.degToRad(a.centro) - ampiezza / 2;
  const g = new THREE.CylinderGeometry(RAGGIO, RAGGIO, altezza, 64, 1, true, inizio, ampiezza);
  // visto da dentro l'immagine verrebbe specchiata: si gira la coordinata u
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
  // la base dell'immagine (i tetti) poco sotto l'orizzonte
  g.translate(0, altezza / 2 - RAGGIO * 0.035, 0);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({
    map: tex, transparent: true, depthWrite: false, fog: false, side: THREE.BackSide,
    color: new THREE.Color(luminosita, luminosita, luminosita),
  }));
  m.frustumCulled = false;
  m.name = 'skyline';
  return m;
}

export async function montaSkyline(scena: THREE.Scene, centroA: number) {
  const g = new THREE.Group();
  g.name = 'skyline';
  const [a, b] = await Promise.all([
    arco({ url: '/modelli/skyline_A.webp', centro: centroA, ampiezza: 98 }, 1.35),
    arco({ url: '/modelli/skyline_B.webp', centro: 0, ampiezza: 98 }, 1.35),
  ]);
  g.add(a, b);
  g.renderOrder = 0;
  // segue la telecamera solo in orizzontale: resta sempre all'orizzonte e mai oltre il piano lontano
  const segui = (_r: THREE.WebGLRenderer, _s: THREE.Scene, cam: THREE.Camera) => { g.position.set(cam.position.x, 0, cam.position.z); g.updateMatrixWorld(); };
  a.onBeforeRender = segui; b.onBeforeRender = segui;
  scena.add(g);
  return g;
}
