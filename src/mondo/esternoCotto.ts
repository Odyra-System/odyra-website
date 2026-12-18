// Esterno con la luce di Blender cotta: piazza, marciapiedi, strade, panchine, fioriere e lampioni
// (strumenti/esterno.py). Gli alberi restano vivi. Se la cartella non c'è, resta il terreno provvisorio.
import * as THREE from 'three';
import { caricaCotto } from './cotto';

export async function caricaEsterno(): Promise<THREE.Group | null> {
  try {
    const g = await caricaCotto('/modelli/esterno', 'esterno');
    // alberi: foglie con ritaglio, un po' di luce calda dai lampioni sulle chiome
    const luce = new THREE.HemisphereLight(0x9fb4d8, 0x2a1d10, 0.35);
    g.add(luce);
    return g;
  } catch {
    return null;
  }
}
