// Registro delle stanze: l'unico posto dove si aggiunge una stanza nuova.
// I piani sono categorie permanenti (decisione del 17/12): i prodotti cambiano dentro le stanze, non le stanze.
export type IdStanza = 'esterno' | 'reception' | 'soluzioni' | 'partner' | 'tecnologia' | 'casi';
export type Vec3 = [number, number, number];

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

// Camera di Blender nell'inquadratura ferma di ogni stanza (coordinate di Blender: x, y, z in alto).
// Servono per appoggiare il robottino 3D vivo sopra il fotogramma del video.
export interface Inquadratura { pos: Vec3; guarda: Vec3; fov: number; robot?: Vec3; }
export const INQUADRATURE: Record<IdStanza, Inquadratura> = {
  esterno: { pos: [18, -80, 2.4], guarda: [0, -6, 24], fov: 48 },
  reception: { pos: [-2.3, -8.6, 1.7], guarda: [-5.2, 1.5, 1.55], fov: 50, robot: [-4.0, 2.6, 1.75] },
  soluzioni: { pos: [1.6, -6.2, 1.65], guarda: [-0.6, 2.6, 1.6], fov: 48, robot: [-2.7, 0.8, 1.45] },
  partner: { pos: [1.6, -6.2, 1.65], guarda: [-0.6, 2.6, 1.6], fov: 48, robot: [-2.4, 1.4, 1.5] },
  tecnologia: { pos: [1.6, -6.2, 1.65], guarda: [-0.6, 2.6, 1.6], fov: 48, robot: [-2.7, 0.8, 1.45] },
  casi: { pos: [1.6, -6.2, 1.65], guarda: [-0.6, 2.6, 1.6], fov: 48, robot: [-2.6, 0.6, 1.45] },
};
