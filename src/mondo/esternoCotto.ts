// Esterno con la luce di Blender cotta: piazza, marciapiedi, strade, panchine, fioriere e lampioni
// (strumenti/esterno.py). Alberi e cespugli sono sagome (verde.ts). Se la cartella non c'è, resta il terreno provvisorio.
import * as THREE from 'three';
import { caricaCotto } from './cotto';
import { caricaVerde } from './verde';

export async function caricaEsterno(): Promise<THREE.Group | null> {
  try {
    const [g, verde] = await Promise.all([caricaCotto('/modelli/esterno', 'esterno'), caricaVerde('/modelli/esterno')]);
    if (verde) g.add(verde);
    const luce = new THREE.HemisphereLight(0x9fb4d8, 0x2a1d10, 0.35);
    g.add(luce);
    return g;
  } catch {
    return null;
  }
}
