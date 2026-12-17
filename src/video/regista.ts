// Regista a video: gli spostamenti tra le stanze sono video renderizzati in Blender (strada scelta il 17/12).
// Quando la camera è ferma si vede il fotogramma finale (immagine); sopra ci sono l'HTML e il robottino 3D vivo.
// I ritorni sono gli stessi video al contrario (file "_inv"), quindi niente render in più.
import { STANZE, type IdStanza } from '../config/stanze';
import type { Overlay } from '../ui/overlay';

const BASE = '/video/';
const PIANI_ALTI: IdStanza[] = ['soluzioni', 'partner', 'tecnologia', 'casi'];

type Passo = { video: string } | { ascensore: number };

// Il percorso fino alla reception da qualunque stanza, e il suo inverso.
function versoReception(da: IdStanza): Passo[] {
  if (da === 'esterno') return [{ video: 'esterno' }, { video: 'ingresso' }];
  if (da === 'reception') return [];
  return [{ video: `arrivo_${da}_inv` }, { ascensore: 0 }, { video: 'asc_reception_inv' }];
}
function daReception(a: IdStanza): Passo[] {
  if (a === 'esterno') return [{ video: 'ingresso_inv' }, { video: 'esterno_inv' }];
  if (a === 'reception') return [];
  return [{ video: 'asc_reception' }, { ascensore: STANZE[a].piano }, { video: `arrivo_${a}` }];
}
export function percorso(da: IdStanza, a: IdStanza): Passo[] {
  if (da === a) return [];
  const daAlto = PIANI_ALTI.includes(da), aAlto = PIANI_ALTI.includes(a);
  if (daAlto && aAlto) return [{ video: `arrivo_${da}_inv` }, { ascensore: STANZE[a].piano }, { video: `arrivo_${a}` }];
  return [...versoReception(da), ...daReception(a)];
}

export class RegistaVideo {
  stanza: IdStanza = 'esterno';
  piano = 0;
  inViaggio = false;
  readonly movimentoRidotto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  suArrivo: ((id: IdStanza) => void) | null = null;
  suPartenza: ((da: IdStanza, a: IdStanza) => void) | null = null;
  primaDiPartire: ((da: IdStanza, a: IdStanza) => Promise<void>) | null = null; // es. il robottino indica l'ascensore

  private fermo = document.createElement('img');
  private schermi = [document.createElement('video'), document.createElement('video')];
  private attivo = 0;
  private saltato = false;
  private corsa = 0;
  private inCoda: IdStanza | null = null;
  private veloDaTogliere = false;

  constructor(contenitore: HTMLElement, private ui: Overlay) {
    this.fermo.className = 'fermo';
    this.fermo.alt = '';
    this.fermo.decoding = 'async';
    contenitore.append(this.fermo);
    for (const v of this.schermi) {
      v.className = 'filmato';
      v.muted = true; v.playsInline = true; v.preload = 'auto';
      v.setAttribute('aria-hidden', 'true');
      contenitore.append(v);
    }
  }

  private immagine(id: IdStanza) { return `${BASE}fermo/${id}.webp`; }

  async posizionaSubito(id: IdStanza) {
    this.stanza = id; this.piano = STANZE[id].piano;
    await this.mostraFermo(id);
    this.suArrivo?.(id);
  }

  salta() { this.saltato = true; for (const v of this.schermi) v.pause(); }

  async vaiA(id: IdStanza) {
    if (this.inViaggio) { this.inCoda = id; this.salta(); return; }
    if (id === this.stanza) return;
    const da = this.stanza;
    const mia = ++this.corsa;
    this.inViaggio = true; this.saltato = false;
    this.ui.inViaggio(true);
    this.suPartenza?.(da, id);
    try {
      if (!this.movimentoRidotto) await this.primaDiPartire?.(da, id);
      document.body.classList.add('in-volo');
      if (this.movimentoRidotto) {
        await this.ui.velo(true);
      } else {
        for (const passo of percorso(da, id)) {
          if (this.saltato || mia !== this.corsa) break;
          if ('video' in passo) await this.riproduci(passo.video);
          else await this.ascensore(passo.ascensore);
        }
        if (this.saltato) await this.ui.velo(true);
      }
      this.stanza = id; this.piano = STANZE[id].piano;
      await this.mostraFermo(id);
      this.ui.nascondiPiano();
      this.veloDaTogliere = false;
      await this.ui.velo(false);
    } finally {
      for (const v of this.schermi) v.classList.remove('visibile');
      document.body.classList.remove('in-volo');
      this.inViaggio = false;
      this.ui.inViaggio(false);
    }
    this.suArrivo?.(id);
    const prossima = this.inCoda; this.inCoda = null;
    if (prossima && prossima !== this.stanza) void this.vaiA(prossima);
  }

  private async mostraFermo(id: IdStanza) {
    const src = this.immagine(id);
    if (!this.fermo.src.endsWith(src)) {
      const img = new Image(); img.src = src;
      await img.decode().catch(() => {});
      this.fermo.src = src;
    }
  }

  // Riproduce un video sopra il fermo. Il video nuovo si mostra solo quando il suo primo fotogramma è pronto,
  // così il passaggio da un video all'altro non lampeggia.
  private riproduci(nome: string): Promise<void> {
    const v = this.schermi[this.attivo ^ 1];
    const vecchio = this.schermi[this.attivo];
    return new Promise<void>((fatto) => {
      let finito = false;
      const chiudi = () => { if (finito) return; finito = true; v.onended = null; v.onerror = null; clearInterval(controllo); fatto(); };
      v.src = `${BASE}${nome}.mp4`;
      v.currentTime = 0;
      v.onerror = chiudi; // video mancante: si salta il pezzo, non si blocca il sito
      v.onended = chiudi;
      const controllo = setInterval(() => { if (this.saltato) chiudi(); }, 100);
      v.play().then(() => {
        const mostra = () => {
          v.classList.add('visibile');
          vecchio.classList.remove('visibile');
          this.attivo ^= 1;
          if (this.veloDaTogliere) { this.veloDaTogliere = false; void this.ui.velo(false); }
          // il fermo prende l'ultimo fotogramma noto: quando il video finisce resta quello
        };
        if ('requestVideoFrameCallback' in v) (v as any).requestVideoFrameCallback(mostra); else mostra();
      }).catch(chiudi);
    });
  }

  // Tra un video e l'altro, l'ascensore: velo scuro e indicatore del piano.
  private async ascensore(n: number) {
    await this.ui.velo(true);
    for (const v of this.schermi) v.classList.remove('visibile');
    this.ui.mostraPiano(n);
    const fine = performance.now() + 1400;
    while (performance.now() < fine && !this.saltato) await new Promise((r) => setTimeout(r, 50));
    this.ui.nascondiPiano();
    this.veloDaTogliere = true; // lo toglie il prossimo video quando ha il primo fotogramma
  }
}
