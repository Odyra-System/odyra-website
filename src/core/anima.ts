import type { Motore } from './motore';

// Gettone di un viaggio: si può saltare (arriva subito alla fine) o annullare (si ferma dov'è).
export class Gettone {
  saltato = false;
  annullato = false;
}

export class Annullato extends Error {}

export const facile = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function anima(m: Motore, durata: number, passo: (t: number) => void, g: Gettone): Promise<void> {
  return new Promise((ok, ko) => {
    if (g.annullato) return ko(new Annullato());
    if (g.saltato || durata <= 0) { passo(1); m.richiediRender(); return ok(); }
    let t = 0;
    m.aggiungi((dt) => {
      if (g.annullato) { ko(new Annullato()); return true; }
      t = g.saltato ? 1 : Math.min(1, t + dt / durata);
      passo(t);
      if (t >= 1) { ok(); return true; }
      return false;
    });
  });
}

export function attendi(m: Motore, secondi: number, g: Gettone) {
  return anima(m, secondi, () => {}, g);
}
