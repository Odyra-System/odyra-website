// Città di notte attorno alla sede: un panorama a 360° renderizzato in Blender (strumenti/citta.py),
// usato come sfondo della scena. Se l'immagine non c'è resta il cielo a gradiente.
import * as THREE from 'three';

export const PANORAMA = '/modelli/panorama.webp';
// rotazione del panorama attorno all'asse verticale (radianti): allinea il nord di Blender alla scena
export const ROTAZIONE = 0;

export async function montaPanorama(scena: THREE.Scene, cielo: THREE.Object3D): Promise<boolean> {
  try {
    const t = await new THREE.TextureLoader().loadAsync(PANORAMA);
    t.mapping = THREE.EquirectangularReflectionMapping;
    t.colorSpace = THREE.SRGBColorSpace;
    scena.background = t;
    scena.backgroundRotation.set(0, ROTAZIONE, 0);
    scena.backgroundIntensity = 1;
    cielo.visible = false;
    return true;
  } catch {
    return false;
  }
}
