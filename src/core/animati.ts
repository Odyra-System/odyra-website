// Cose che si muovono da sole (robottini, schermi, ologrammi). Il motore rende di continuo solo
// finché almeno una di queste è visibile; quando escono di scena si torna al rendering a richiesta.
import type * as THREE from 'three';

export interface Animato { oggetto: THREE.Object3D; passo: (dt: number) => void }
export const animati = new Set<Animato>();

export function visibile(o: THREE.Object3D) {
  for (let x: THREE.Object3D | null = o; x; x = x.parent) if (!x.visible) return false;
  let radice: THREE.Object3D = o;
  while (radice.parent) radice = radice.parent;
  return (radice as THREE.Scene).isScene === true;
}

export function registra(oggetto: THREE.Object3D, passo: (dt: number) => void) {
  const a = { oggetto, passo };
  animati.add(a);
  return a;
}

// quando un piano viene liberato, i suoi animati spariscono con lui
export function dimentica(gruppo: THREE.Object3D) {
  for (const a of [...animati]) {
    let x: THREE.Object3D | null = a.oggetto;
    while (x && x !== gruppo) x = x.parent;
    if (x === gruppo) animati.delete(a);
  }
}

// compito per il motore: true = niente di visibile da animare, il motore si ferma
export function passoAnimati(dt: number) {
  let qualcuno = false;
  for (const a of animati) if (visibile(a.oggetto)) { a.passo(dt); qualcuno = true; }
  return !qualcuno;
}
