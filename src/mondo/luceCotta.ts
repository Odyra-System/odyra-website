// Luce calcolata in Blender (Cycles) e stampata su pareti, pavimento e soffitto (lightmap).
// Quelle superfici diventano materiali "fissi" (non sentono le luci della scena): colore × luce cotta.
// La texture tiene la luce divisa per 4 in sRGB; qui si rimoltiplica (× π per la convenzione di three).
import * as THREE from 'three';

const INTENSITA = 4 * Math.PI;

export async function caricaLuce(url: string): Promise<THREE.Texture> {
  const t = await new THREE.TextureLoader().loadAsync(url);
  t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.channel = 0;
  return t;
}

// colori: nome del materiale (com'è nel modello) → colore della superficie
export function applicaLuce(scena: THREE.Object3D, luce: THREE.Texture, colori: Record<string, number>) {
  const fatti: Record<string, THREE.MeshBasicMaterial> = {};
  scena.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || Array.isArray(m.material)) return;
    const nome = (m.material as THREE.Material).name;
    if (!(nome in colori)) return;
    fatti[nome] ??= new THREE.MeshBasicMaterial({ name: nome + '_cotto', color: colori[nome], lightMap: luce, lightMapIntensity: INTENSITA });
    m.material = fatti[nome];
    m.receiveShadow = false;
  });
}
