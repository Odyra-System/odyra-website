// Regista: porta la telecamera da una stanza all'altra lungo percorsi curvi, con l'ascensore tra i piani.
import * as THREE from 'three';
import type { IdPiano } from '../mondo/piani/cotti';
import { STANZE, PUNTI, CATENA_TERRA, catenaPiano, type IdStanza, type Vec3 } from '../config/stanze';
import { Motore } from '../core/motore';
import { anima, attendi, facile, Gettone, Annullato } from '../core/anima';
import { Ascensore, impostaPorte } from '../mondo/ascensore';
import type { PianoTerra } from '../mondo/provvisorio/terra';
import { libera } from '../mondo/provvisorio/kit';
import { dimentica } from '../core/animati';
import type { Overlay } from '../ui/overlay';

type Modulo = { costruisci: (r: THREE.WebGLRenderer) => THREE.Group | Promise<THREE.Group> };
// i quattro piani con la luce di Blender cotta: un solo modulo, una scheda per piano
// PRONTI: i piani già cotti; gli altri usano ancora le stanze vecchie finché non arrivano
const PRONTI = new Set<IdPiano>(['soluzioni', 'partner', 'tecnologia', 'casi']);
const VECCHI: Record<IdPiano, () => Promise<Modulo>> = {
  soluzioni: () => import('../mondo/piani/piano2'),
  partner: () => import('../mondo/piani/piano1'),
  tecnologia: () => import('../mondo/piani/piano1'),
  casi: () => import('../mondo/piani/piano2'),
};
const cotto = (id: IdPiano): Promise<Modulo> =>
  PRONTI.has(id)
    ? import('../mondo/piani/cotti').then((m) => ({ costruisci: (r: THREE.WebGLRenderer) => m.costruisci(r, id) }))
    : VECCHI[id]();

const CARICATORI: Record<number, () => Promise<Modulo>> = {
  1: () => cotto('soluzioni'),
  2: () => cotto('partner'),
  3: () => cotto('tecnologia'),
  4: () => cotto('casi'),
};

const v = (a: Vec3) => new THREE.Vector3(a[0], a[1], a[2]);
const liscio = (x: number, a: number, b: number) => {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export class Regista {
  stanza: IdStanza = 'esterno';
  piano = 0;
  inViaggio = false;
  private gettone: Gettone | null = null;
  private inAscensore = false;
  private inCoda: IdStanza | null = null;
  private guarda = new THREE.Vector3();
  private piani = new Map<number, THREE.Group>();
  private caricamenti = new Map<number, Promise<THREE.Group>>();
  readonly movimentoRidotto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  suArrivo: ((id: IdStanza) => void) | null = null;
  suPartenza: ((da: IdStanza, a: IdStanza) => void) | null = null;

  constructor(private m: Motore, private terra: PianoTerra, private asc: Ascensore, private ui: Overlay,
              private ritardoProva = 0) {
    this.piani.set(0, terra.gruppo);
  }

  private statoPorte = 0;
  private porteIngresso(t: number) { this.statoPorte = t; impostaPorte(this.terra.porte, t); }

  salta() { if (this.gettone) this.gettone.saltato = true; }

  // ---------- caricamento dei piani ----------
  caricaPiano(n: number): Promise<THREE.Group> {
    const g = this.piani.get(n);
    if (g) return Promise.resolve(g);
    let p = this.caricamenti.get(n);
    if (!p) {
      p = (async () => {
        if (this.ritardoProva) await new Promise((r) => setTimeout(r, this.ritardoProva));
        const mod = await CARICATORI[n]();
        const grp = await mod.costruisci(this.m.renderer);
        grp.visible = false;
        this.m.scena.add(grp);
        this.piani.set(n, grp);
        this.caricamenti.delete(n);
        return grp;
      })();
      this.caricamenti.set(n, p);
    }
    return p;
  }

  /**
   * Prepara la GPU prima di mostrare un piano, così all'apertura delle porte non c'è il fermo di
   * 0,5–0,7 s misurato il 19/12 nel Chrome di Riccardo (un solo fotogramma da 710 ms).
   * Shader: three sceglie il programma in base alle luci visibili; compilando col piano nascosto
   * venivano compilati per le luci del piano vecchio e ricompilati tutti all'arrivo. Si compila
   * quindi nello stato d'arrivo (piano nuovo visibile, gli altri nascosti), in modo sincrono:
   * nessun fotogramma vede lo scambio. Texture: caricate sulla GPU una per fotogramma.
   */
  private preparati = new WeakMap<THREE.Group, Promise<void>>();
  private prepara(grp: THREE.Group): Promise<void> {
    let p = this.preparati.get(grp);
    if (!p) { p = this.preparaGPU(grp); this.preparati.set(grp, p); }
    return p;
  }

  private async preparaGPU(grp: THREE.Group) {
    const r = this.m.renderer;
    const visibili = this.m.scena.children.filter((c) => c.visible && c.name.startsWith('piano-'));
    for (const c of visibili) c.visible = false;
    grp.visible = true;
    // si compila per il bersaglio vero del disegno: con il bagliore la scena va in un buffer, senza
    // tone mapping, e quegli shader sono diversi da quelli per lo schermo (misura 19/12: reception)
    const rtPrima = r.getRenderTarget();
    r.setRenderTarget(this.m.bersaglioScena);
    const pronto = r.compileAsync(this.m.scena, this.m.camera); // la compilazione parte qui, sincrona
    r.setRenderTarget(rtPrima);
    grp.visible = false;
    for (const c of visibili) c.visible = true;
    const texture = new Set<THREE.Texture>();
    grp.traverse((o) => {
      const mat = (o as THREE.Mesh).material;
      if (!mat) return;
      for (const m of Array.isArray(mat) ? mat : [mat]) {
        for (const val of Object.values(m)) if ((val as THREE.Texture)?.isTexture) texture.add(val as THREE.Texture);
        const uni = (m as THREE.ShaderMaterial).uniforms;
        if (uni) for (const u of Object.values(uni)) if ((u?.value as THREE.Texture)?.isTexture) texture.add(u.value as THREE.Texture);
      }
    });
    for (const t of texture) {
      if ((t as THREE.VideoTexture).isVideoTexture) continue;
      await new Promise((ok) => { requestAnimationFrame(ok); setTimeout(ok, 60); }); // anche a pagina nascosta
      r.initTexture(t);
    }
    await pronto;
    // un giro di prova invisibile (sei viste da 16 px dal centro del piano): carica le geometrie e
    // compila le varianti che nascono solo disegnando, come quelle del riflesso del pavimento
    await new Promise((ok) => { requestAnimationFrame(ok); setTimeout(ok, 60); });
    const rt = new THREE.WebGLCubeRenderTarget(16);
    const cc = new THREE.CubeCamera(0.1, 60, rt);
    cc.position.set(0, 1.6, -1.5); // centro dei piani (x -10..10, z -10..7)
    const prima = this.m.scena.children.filter((c) => c.visible && c.name.startsWith('piano-'));
    for (const c of prima) c.visible = false;
    grp.visible = true;
    try { cc.update(r, this.m.scena); } finally {
      grp.visible = false;
      for (const c of prima) c.visible = true;
      rt.dispose();
    }
  }

  private mostraPiano(n: number) {
    for (const [k, g] of this.piani) {
      g.visible = k === n;
      if (k !== 0 && k !== n) { // libera la memoria della GPU dei piani lasciati
        this.m.scena.remove(g); dimentica(g); libera(g); this.piani.delete(k);
      }
    }
    this.piano = n;
    this.asc.indica(n);
    this.m.richiediRender();
  }

  private posa(p: { pos: Vec3; guarda: Vec3; fov?: number }) {
    const c = this.m.camera;
    c.position.copy(v(p.pos));
    this.guarda.copy(v(p.guarda));
    c.lookAt(this.guarda);
    c.fov = p.fov ?? 58; c.updateProjectionMatrix();
    this.m.richiediRender();
  }

  // ---------- arrivo diretto (primo caricamento o movimento ridotto) ----------
  async posizionaSubito(id: IdStanza) {
    const s = STANZE[id];
    if (s.piano > 0) await this.prepara(await this.caricaPiano(s.piano));
    this.mostraPiano(s.piano);
    this.porteIngresso(id === 'esterno' ? 0 : 1);
    this.asc.imposta(1);
    this.posa(PUNTI[id]);
    this.stanza = id;
  }

  // ---------- viaggio ----------
  // la reception si carica dopo l'esterno (main.ts): chi entra prima che sia pronta aspetta qui
  attesaTerra: Promise<unknown> = Promise.resolve();

  async vaiA(id: IdStanza) {
    if (this.inAscensore) { this.inCoda = id; return; } // le porte sono chiuse: si cambia meta all'uscita
    if (this.gettone) this.gettone.annullato = true;
    if (id === this.stanza && !this.inViaggio) return;
    const g = new Gettone();
    this.gettone = g;
    this.inViaggio = true;
    this.ui.inViaggio(true);
    this.suPartenza?.(this.stanza, id);
    try {
      if (id !== 'esterno') await this.attesaTerra;
      if (g.annullato) return;
      if (this.movimentoRidotto) await this.taglio(id, g);
      else await this.viaggio(id, g);
      this.stanza = id;
      this.suArrivo?.(id);
    } catch (e) {
      if (!(e instanceof Annullato)) throw e;
      return;
    } finally {
      if (this.gettone === g) { this.gettone = null; this.inViaggio = false; this.ui.inViaggio(false); }
    }
    if (this.inCoda) { const q = this.inCoda; this.inCoda = null; if (q !== id) void this.vaiA(q); }
  }

  private async taglio(id: IdStanza, g: Gettone) {
    await this.ui.velo(true);
    if (STANZE[id].piano > 0) await this.caricaPiano(STANZE[id].piano);
    await this.posizionaSubito(id);
    void g;
    await this.ui.velo(false);
  }

  private catenaCorrente(): string[] {
    return this.piano === 0 ? CATENA_TERRA : catenaPiano(this.stanzaDelPiano());
  }
  private stanzaDelPiano(): IdStanza {
    return (Object.values(STANZE).find((s) => s.piano === this.piano)?.id ?? 'esterno');
  }

  // nodo della catena più vicino alla telecamera: da lì si riparte anche dopo un cambio di meta
  private indiceVicino(catena: string[]) {
    const p = this.m.camera.position;
    let best = 0, d = Infinity;
    catena.forEach((n, i) => { const dd = v(PUNTI[n].pos).distanceTo(p); if (dd < d) { d = dd; best = i; } });
    return best;
  }

  private tratto(catena: string[], da: number, a: number): string[] {
    const out: string[] = [];
    if (da <= a) for (let i = da; i <= a; i++) out.push(catena[i]);
    else for (let i = da; i >= a; i--) out.push(catena[i]);
    return out;
  }

  private async viaggio(id: IdStanza, g: Gettone) {
    const meta = STANZE[id];
    const catena = this.catenaCorrente();
    const da = this.indiceVicino(catena);
    if (meta.piano === this.piano) {
      await this.cammina(catena, da, catena.indexOf(id), g);
      if (id === 'esterno') { const p0 = this.statoPorte; await anima(this.m, 0.8, (t) => this.porteIngresso(p0 * (1 - t)), g); }
      return;
    }
    // cambio piano: si comincia subito a caricare, mentre si cammina verso l'ascensore
    const caricamento = this.caricaPiano(meta.piano);
    const iCabina = this.piano === 0 ? catena.indexOf('cabina') : 0;
    const nodi = this.tratto(catena, da, iCabina).map((n) => (n === 'cabina_girata' ? 'cabina' : n));
    await this.camminaNodi(nodi, g, PUNTI.cabina);
    this.inAscensore = true;
    try {
      const g0 = this.guarda.clone(), g1 = v(PUNTI.cabina_girata.guarda);
      await Promise.all([
        anima(this.m, 0.9, (t) => { this.guarda.lerpVectors(g0, g1, facile(t)); this.m.camera.lookAt(this.guarda); }, g),
        (async () => { await attendi(this.m, 0.25, g); await anima(this.m, 0.7, (t) => this.asc.imposta(1 - facile(t)), g); })(),
      ]);
      this.ui.mostraPiano(meta.piano);
      this.asc.indica(this.piano, meta.piano);
      const lento = setTimeout(() => this.ui.pianoLento(), 2500);
      try {
        // la GPU si prepara qui, a porte chiuse: gli eventuali fotogrammi lunghi non si vedono camminando
        await Promise.all([caricamento.then((grp) => this.prepara(grp)), attendi(this.m, 1.1, new Gettone())]);
      } finally { clearTimeout(lento); }
      this.mostraPiano(meta.piano);
      this.porteIngresso(1);
      this.ui.nascondiPiano();
      await anima(this.m, 0.7, (t) => this.asc.imposta(facile(t)), g);
    } finally { this.inAscensore = false; }
    if (this.inCoda && STANZE[this.inCoda].piano !== meta.piano) return; // la nuova meta è su un altro piano
    const arrivo = meta.piano === 0 ? CATENA_TERRA : catenaPiano(id);
    const iPartenza = meta.piano === 0 ? arrivo.indexOf('cabina') : 0;
    await this.cammina(arrivo, iPartenza, arrivo.indexOf(id), g, true);
  }

  private cammina(catena: string[], da: number, a: number, g: Gettone, daCabina = false) {
    let nodi = this.tratto(catena, da, a);
    if (daCabina) nodi = nodi.slice(1);
    return this.camminaNodi(nodi, g, PUNTI[catena[a]]);
  }

  private async camminaNodi(nodi: string[], g: Gettone, fine: { guarda: Vec3; fov?: number }) {
    const passaPorta = nodi.includes('porta_fuori') && nodi.includes('porta_dentro');
    const p0 = this.statoPorte;
    const porte = passaPorta && p0 < 1 ? anima(this.m, 0.9, (t) => this.porteIngresso(p0 + (1 - p0) * facile(t)), g) : null;
    await Promise.all([this.percorso(nodi, g, fine), porte]);
  }

  private percorso(nodi: string[], g: Gettone, fine: { guarda: Vec3; fov?: number }) {
    const c = this.m.camera;
    const punti = [c.position.clone()];
    for (const n of nodi) {
      const p = v(PUNTI[n].pos);
      if (p.distanceTo(punti[punti.length - 1]) > 0.05) punti.push(p);
    }
    const g0 = this.guarda.clone(), gF = v(fine.guarda);
    const f0 = c.fov, fF = fine.fov ?? 58;
    const curva = punti.length > 1 ? new THREE.CatmullRomCurve3(punti, false, 'centripetal') : null;
    const lung = curva ? curva.getLength() : 0;
    const durata = curva ? THREE.MathUtils.clamp(lung / 4.2, 0.7, 5.5) : 0.6;
    const avanti = new THREE.Vector3(), tan = new THREE.Vector3(), q = new THREE.Vector3();
    return anima(this.m, durata, (t) => {
      const s = facile(t);
      if (curva) {
        curva.getPointAt(s, c.position);
        curva.getTangentAt(Math.min(s, 0.995), tan);
        tan.y *= 0.2; tan.normalize();
        avanti.copy(c.position).addScaledVector(tan, 6); avanti.y = c.position.y - 0.1;
      } else avanti.copy(gF);
      const a = curva ? liscio(s, 0, 0.25) : 1, b = curva ? liscio(s, 0.55, 1) : s;
      q.lerpVectors(g0, avanti, a).lerp(gF, b);
      this.guarda.copy(q);
      c.lookAt(q);
      c.fov = THREE.MathUtils.lerp(f0, fF, s); c.updateProjectionMatrix();
    }, g);
  }
}
