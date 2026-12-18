// Registro delle stanze: l'unico posto dove si aggiunge una stanza nuova.
export type IdStanza = 'esterno' | 'reception' | 'soluzioni' | 'partner' | 'tecnologia' | 'casi';
export type Vec3 = [number, number, number];

export interface Punto {
  pos: Vec3;
  guarda: Vec3;
  fov?: number;
}

export interface Stanza {
  id: IdStanza;
  percorso: string; // indirizzo della pagina HTML della stanza
  piano: number;
  etichetta: string;
}

export const STANZE: Record<IdStanza, Stanza> = {
  esterno: { id: 'esterno', percorso: '/', piano: 0, etichetta: 'Esterno' },
  reception: { id: 'reception', percorso: '/reception/', piano: 0, etichetta: 'Reception' },
  soluzioni: { id: 'soluzioni', percorso: '/soluzioni/', piano: 1, etichetta: 'Soluzioni' },
  partner: { id: 'partner', percorso: '/partner/', piano: 2, etichetta: 'Partner' },
  tecnologia: { id: 'tecnologia', percorso: '/tecnologia/', piano: 3, etichetta: 'Tecnologia' },
  casi: { id: 'casi', percorso: '/casi/', piano: 4, etichetta: 'Casi e risultati' },
};

export function stanzaDaPercorso(pathname: string): IdStanza {
  const p = pathname.endsWith('/') ? pathname : pathname + '/';
  for (const s of Object.values(STANZE)) if (s.percorso === p) return s.id;
  return 'esterno';
}

// Punti della telecamera. Ogni piano è una catena: si va da un punto all'altro passando per quelli in mezzo.
export const PUNTI: Record<string, Punto> = {
  esterno: { pos: [40, 3, 98], guarda: [-22, 30, 0], fov: 46 },
  porta_fuori: { pos: [0, 1.7, 19], guarda: [0, 1.7, 8], fov: 55 },
  porta_dentro: { pos: [0, 1.7, 8], guarda: [0, 1.6, 0], fov: 60 },
  reception: { pos: [-1.5, 1.75, 2.6], guarda: [-4.2, 1.75, -2.4], fov: 55 },
  asc_fronte: { pos: [0, 1.7, -3.2], guarda: [0, 1.6, -9], fov: 60 },
  cabina: { pos: [0, 1.7, -8.6], guarda: [0, 1.6, -12], fov: 62 },
  cabina_girata: { pos: [0, 1.7, -8.6], guarda: [0, 1.6, 0], fov: 62 },
  asc_uscita: { pos: [0, 1.7, -4], guarda: [0, 1.6, 4], fov: 60 },
  // inquadrature d'arrivo dei piani con la luce cotta (dalle camere cam_arrivo dei file Blender)
  soluzioni: { pos: [2.6, 1.7, -3.6], guarda: [-1.5, 1.25, 6.0], fov: 56 },
  partner: { pos: [1.8, 1.65, -2.6], guarda: [-6.0, 1.0, 3.6], fov: 58 },
  tecnologia: { pos: [-3.5, 1.75, 0.5], guarda: [-1.5, 1.65, 6], fov: 58 }, // stanza vecchia finché arriva la cotta
  casi: { pos: [0, 2.5, -2.2], guarda: [0, 1.7, 6.5], fov: 55 }, // stanza vecchia finché arriva la cotta
};

export const CATENA_TERRA = ['esterno', 'porta_fuori', 'porta_dentro', 'reception', 'asc_fronte', 'cabina'];
export function catenaPiano(id: IdStanza): string[] {
  return ['cabina_girata', 'asc_uscita', id];
}
