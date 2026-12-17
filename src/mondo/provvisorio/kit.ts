// PROVVISORIO: forme grigie per il prototipo. Verranno sostituite dai modelli definitivi (GLB da Blender).
import * as THREE from 'three';

function condiviso<T extends THREE.Material>(m: T): T { m.userData.condiviso = true; return m; }

export const MAT = {
  muro: condiviso(new THREE.MeshStandardMaterial({ color: 0xa9b3bf, roughness: 0.85 })),
  muroScuro: condiviso(new THREE.MeshStandardMaterial({ color: 0x55606f, roughness: 0.8 })),
  pavimento: condiviso(new THREE.MeshStandardMaterial({ color: 0x2b3446, roughness: 0.6 })),
  soffitto: condiviso(new THREE.MeshStandardMaterial({ color: 0xc9d1da, roughness: 0.9 })),
  vetro: condiviso(new THREE.MeshStandardMaterial({ color: 0x0c2650, roughness: 0.15, metalness: 0.3 })),
  ciano: condiviso(new THREE.MeshStandardMaterial({ color: 0x5ccbf0, emissive: 0x5ccbf0, emissiveIntensity: 1.2 })),
  terreno: condiviso(new THREE.MeshStandardMaterial({ color: 0x1a2335, roughness: 0.4 })),
  porta: condiviso(new THREE.MeshStandardMaterial({ color: 0x8fa0b5, roughness: 0.3, metalness: 0.6 })),
  robot: condiviso(new THREE.MeshStandardMaterial({ color: 0xeef3f8, roughness: 0.4 })),
  occhi: condiviso(new THREE.MeshStandardMaterial({ color: 0x071a3a, roughness: 0.2 })),
};

const cuboUnitario = new THREE.BoxGeometry(1, 1, 1);
cuboUnitario.userData.condiviso = true;

// Scatola da angolo minimo e massimo: comoda per stanze e muri.
export function scatola(min: [number, number, number], max: [number, number, number], mat: THREE.Material, ombre = true) {
  const m = new THREE.Mesh(cuboUnitario, mat);
  m.scale.set(max[0] - min[0], max[1] - min[1], max[2] - min[2]);
  m.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
  m.castShadow = ombre; m.receiveShadow = true;
  m.matrixAutoUpdate = false; m.updateMatrix();
  return m;
}

// Muro lungo x a profondità z, con un'apertura [x0, x1] alta h.
export function muroConApertura(g: THREE.Group, z: number, x0: number, x1: number, h: number,
                                 alt = 5, larg = 10, sp = 0.3, mat = MAT.muro) {
  g.add(scatola([-larg, 0, z - sp / 2], [x0, alt, z + sp / 2], mat));
  g.add(scatola([x1, 0, z - sp / 2], [larg, alt, z + sp / 2], mat));
  g.add(scatola([x0, h, z - sp / 2], [x1, alt, z + sp / 2], mat));
}

// Stanza tipo di un piano: pavimento, soffitto, muri, apertura dell'ascensore sul fondo (z = -7).
export function guscioStanza(g: THREE.Group, alt = 5) {
  g.add(scatola([-10, -0.2, -7], [10, 0, 10], MAT.pavimento, false));
  g.add(scatola([-10, alt, -7], [10, alt + 0.2, 10], MAT.soffitto, false));
  g.add(scatola([-10.3, 0, -7], [-10, alt, 10], MAT.muro));
  g.add(scatola([10, 0, -7], [10.3, alt, 10], MAT.muro));
  muroConApertura(g, -7, -1.1, 1.1, 2.6, alt);
  // cornice luminosa dell'ascensore
  g.add(scatola([-1.25, 0, -6.84], [-1.1, 2.75, -6.8], MAT.ciano, false));
  g.add(scatola([1.1, 0, -6.84], [1.25, 2.75, -6.8], MAT.ciano, false));
  g.add(scatola([-1.25, 2.6, -6.84], [1.25, 2.75, -6.8], MAT.ciano, false));
}

// Segnaposto del robottino: sfera con due occhi. PROVVISORIO.
export function robottino(x: number, y: number, z: number, r = 0.45) {
  const g = new THREE.Group();
  const corpo = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 24), MAT.robot);
  corpo.castShadow = true;
  g.add(corpo);
  for (const s of [-1, 1]) {
    const o = new THREE.Mesh(new THREE.SphereGeometry(r * 0.12, 16, 12), MAT.occhi);
    o.scale.set(0.8, 1.3, 0.5);
    o.position.set(s * r * 0.35, r * 0.15, r * 0.93);
    g.add(o);
  }
  g.position.set(x, y, z);
  g.name = 'robottino';
  return g;
}

export function libera(o: THREE.Object3D) {
  o.traverse((x) => {
    const m = x as THREE.Mesh;
    if (m.geometry && !m.geometry.userData.condiviso) m.geometry.dispose();
    const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
    for (const mm of mats) if (!mm.userData.condiviso) mm.dispose();
  });
}
