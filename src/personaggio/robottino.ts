// Il robottino: modello di Blender (public/modelli/receptionist.glb) animato dal codice.
// Gli stati non sono animazioni registrate: si calcolano a ogni fotogramma, così il viso
// può seguire la voce vera (livello audio) e lo sguardo può seguire la telecamera.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { registra } from '../core/animati';

export type Stato = 'riposo' | 'ascolta' | 'pensa' | 'parla' | 'guida';
export const STATI: Stato[] = ['riposo', 'ascolta', 'pensa', 'parla', 'guida'];

const URL_MODELLO = '/modelli/receptionist.glb';
const CIANO = new THREE.Color(0x5ccbf0);
const LUCE = new THREE.Color(0x1aa6ea); // più satura: col tone mapping AgX il ciano pieno sbianca
let modello: Promise<THREE.Object3D> | null = null;
let ambiente: THREE.Texture | null = null;

function caricaModello() {
  return (modello ??= new GLTFLoader().loadAsync(URL_MODELLO).then((g) => g.scene));
}

// riflessi della visiera: una stanza neutra pre-calcolata, usata solo dai materiali del robottino
function riflessi(renderer: THREE.WebGLRenderer) {
  if (!ambiente) {
    const pm = new THREE.PMREMGenerator(renderer);
    ambiente = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
  }
  return ambiente;
}

// smorzamento esponenziale: indipendente dai fotogrammi al secondo
const verso = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const versoAngolo = (a: number, b: number, k: number, dt: number) => {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * (1 - Math.exp(-k * dt));
};

export interface Opzioni { cuffie?: boolean; aureola?: boolean; orbita?: boolean }

interface Pezzo { o: THREE.Object3D; base: THREE.Vector3; scala: THREE.Vector3 }

export class Robottino {
  readonly gruppo = new THREE.Group();   // posizione nel mondo
  private corpo = new THREE.Group();     // galleggia e si gira
  private occhi: Pezzo[] = [];
  private bocca!: Pezzo;
  private luce!: THREE.MeshStandardMaterial;
  private anelli: THREE.Object3D[] = [];

  stato: Stato = 'riposo';
  livello = 0;                          // 0..1, volume della voce (da fuori)
  bersaglio: THREE.Vector3 | null = null; // dove guarda; null = davanti a sé
  ridotto = false;                      // movimento ridotto: niente galleggiamento ampio
  prePasso: ((dt: number) => void) | null = null; // logica in più (es. la receptionist)
  static sguardo: THREE.Vector3 | null = null;   // di solito la telecamera: tutti ti guardano
  // l'agente vocale collegato: quando c'è, il robot che si vede ascolta, pensa e parla con lui
  static agente: { stato: Stato | null; livello: (dt: number) => number } = { stato: null, livello: () => 0 };
  private orbita: THREE.Object3D | null = null;

  private t = Math.random() * 10;
  private prossimoBattito = 2;
  private battito = 1;                  // 1 = occhi aperti
  private sguardo = new THREE.Vector2();
  private sguardoMeta = new THREE.Vector2();
  private prossimoSguardo = 1;
  private sc = { ox: 1, oy: 1, bx: 1, by: 1, luce: 1.6, incl: 0, alt: 0 };

  static async crea(renderer: THREE.WebGLRenderer, raggio = 0.45, op: Opzioni = {}) {
    const r = new Robottino();
    const sorgente = await caricaModello();
    const m = sorgente.clone(true);
    const env = riflessi(renderer);
    const materiali = new Map<THREE.Material, THREE.Material>();
    m.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      const orig = mesh.material as THREE.MeshStandardMaterial;
      let mat = materiali.get(orig) as THREE.MeshStandardMaterial | undefined;
      if (!mat) { // materiali propri per ogni robottino: il viso si accende da solo
        mat = orig.clone();
        mat.envMap = env;
        mat.envMapIntensity = orig.name === 'visiera' ? 0.55 : 0.6;
        if (orig.name === 'luce_ciano') { mat.emissive.copy(LUCE); mat.color.copy(CIANO); r.luce = mat; }
        materiali.set(orig, mat);
      }
      mesh.material = mat;
    });
    const pezzo = (n: string): Pezzo => {
      const o = m.getObjectByName(n);
      if (!o) throw new Error(`robottino: manca ${n}`);
      return { o, base: o.position.clone(), scala: o.scale.clone() };
    };
    r.occhi = [pezzo('occhio_s'), pezzo('occhio_d')];
    r.bocca = pezzo('bocca');
    r.anelli = ['anello_s', 'anello_d'].map((n) => m.getObjectByName(n)!);
    if (op.cuffie === false) {
      for (const n of ['archetto', 'microfono', 'mic_punta', 'padiglione_s', 'padiglione_d', 'anello_s', 'anello_d'])
        m.getObjectByName(n)!.visible = false;
      r.anelli = [];
    }
    if (op.aureola) { // anello luminoso sopra la testa: lo specialista della tecnologia
      const a = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 10, 64), r.luce);
      a.rotation.x = Math.PI / 2; a.position.y = 1.32; m.add(a); r.anelli.push(a);
    }
    if (op.orbita) { // anello che gli gira intorno: il robot della experience room
      const o = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.022, 8, 96), r.luce);
      o.rotation.set(Math.PI / 2 - 0.35, 0, 0.2); m.add(o); r.orbita = o;
    }
    r.bersaglio = Robottino.sguardo;
    registra(r.gruppo, (dt) => { r.prePasso?.(dt); r.aggiorna(dt); });
    m.scale.setScalar(raggio);
    r.corpo.add(m);
    r.gruppo.add(r.corpo);
    r.gruppo.name = 'robottino';
    return r;
  }

  // da chiamare a ogni fotogramma mentre il robottino si vede
  aggiorna(dt: number) {
    this.t += dt;
    const ag = Robottino.agente;
    const s: Stato = this.stato === 'guida' || !ag.stato ? this.stato : ag.stato;
    if (ag.stato === 'parla') this.livello = ag.livello(dt);
    else if (ag.stato) this.livello = 0;
    const t = this.t, sc = this.sc;

    // battito delle palpebre, ogni 2,5-5,5 s (non mentre pensa)
    this.prossimoBattito -= dt;
    if (this.prossimoBattito <= 0) { this.battito = 0; this.prossimoBattito = 2.5 + Math.random() * 3; }
    this.battito = Math.min(1, this.battito + dt / 0.16);
    const palpebra = s === 'pensa' ? 1 : 1 - Math.sin(Math.PI * this.battito) * 0.9;

    // sguardo: piccoli spostamenti a riposo, in alto di lato quando pensa
    this.prossimoSguardo -= dt;
    if (this.prossimoSguardo <= 0) {
      this.prossimoSguardo = s === 'pensa' ? 0.5 + Math.random() * 0.4 : 1.5 + Math.random() * 2.5;
      if (s === 'pensa') this.sguardoMeta.set(0.05 + Math.random() * 0.05, 0.06 + Math.random() * 0.03);
      else if (s === 'riposo') this.sguardoMeta.set((Math.random() - 0.5) * 0.06, (Math.random() - 0.5) * 0.03);
      else this.sguardoMeta.set(0, 0);
    }
    this.sguardo.x = verso(this.sguardo.x, this.sguardoMeta.x, 10, dt);
    this.sguardo.y = verso(this.sguardo.y, this.sguardoMeta.y, 10, dt);

    // forme del viso per stato
    const L = this.livello;
    const meta = {
      riposo: { ox: 1, oy: 1, bx: 1, by: 1, luce: 1.6, incl: 0 },
      ascolta: { ox: 1.12, oy: 1.2, bx: 0.55, by: 1, luce: 1.9 + Math.sin(t * 3) * 0.3, incl: 0.12 },
      pensa: { ox: 1.05, oy: 0.5, bx: 0.45, by: 1, luce: 1.3 + (Math.sin(t * 9) > 0 ? 0.5 : 0), incl: -0.06 },
      parla: { ox: 1, oy: 1 + L * 0.1, bx: 1 - L * 0.3, by: 1 + L * 5, luce: 1.6 + L * 1.4, incl: 0 },
      guida: { ox: 1, oy: 0.92, bx: 0.8, by: 1, luce: 1.8, incl: 0 },
    }[s];
    const k = s === 'parla' ? 30 : 8; // la bocca segue la voce più in fretta
    sc.ox = verso(sc.ox, meta.ox, 8, dt); sc.oy = verso(sc.oy, meta.oy, 8, dt);
    sc.bx = verso(sc.bx, meta.bx, k, dt); sc.by = verso(sc.by, meta.by, k, dt);
    sc.luce = verso(sc.luce, meta.luce, 12, dt);
    sc.incl = verso(sc.incl, meta.incl, 4, dt);

    for (const o of this.occhi) {
      o.o.scale.set(o.scala.x * sc.ox, o.scala.y * sc.oy * palpebra, o.scala.z);
      o.o.position.set(o.base.x + this.sguardo.x, o.base.y + this.sguardo.y, o.base.z);
    }
    this.bocca.o.scale.set(this.bocca.scala.x * sc.bx, this.bocca.scala.y * sc.by, this.bocca.scala.z);
    this.luce.emissiveIntensity = sc.luce;
    // anelli delle cuffie: girano piano, più in fretta quando pensa
    const giro = s === 'pensa' ? 3 : 0.4;
    for (const a of this.anelli) a.rotation.z += dt * giro;
    if (this.orbita) this.orbita.rotation.z += dt * (s === 'parla' ? 1.6 : 0.5);

    // galleggiamento e inclinazione
    const amp = this.ridotto ? 0.008 : s === 'guida' ? 0.05 : 0.035;
    const freq = s === 'guida' ? 2.6 : 1.6;
    sc.alt = verso(sc.alt, Math.sin(t * freq) * amp, 6, dt);
    this.corpo.position.y = sc.alt;
    this.corpo.rotation.z = verso(this.corpo.rotation.z, (this.ridotto ? 0 : Math.sin(t * 0.9) * 0.04) + sc.incl * 0.6, 4, dt);

    // si gira verso il bersaglio (telecamera o direzione da indicare)
    let yaw = 0, pitch = s === 'guida' ? 0.18 : 0;
    if (this.bersaglio) {
      const p = this.gruppo.worldToLocal(this.bersaglio.clone());
      yaw = Math.atan2(p.x, p.z);
      if (s !== 'guida') pitch = -Math.atan2(p.y - this.corpo.position.y, Math.hypot(p.x, p.z)) * 0.5;
    }
    this.corpo.rotation.y = versoAngolo(this.corpo.rotation.y, yaw, s === 'guida' ? 5 : 3, dt);
    this.corpo.rotation.x = verso(this.corpo.rotation.x, THREE.MathUtils.clamp(pitch, -0.35, 0.35), 4, dt);
  }

  // visibile davvero (lui e tutti i genitori)?
  visibile() {
    for (let o: THREE.Object3D | null = this.gruppo; o; o = o.parent) if (!o.visible) return false;
    return !!this.gruppo.parent;
  }
}
