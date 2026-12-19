import * as THREE from 'three';
import type { Profilo } from './qualita';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export type Compito = (dt: number) => boolean; // true = finito

// Motore: rende solo quando serve (telecamera in movimento, animazioni, ridimensionamento).
export class Motore {
  readonly renderer: THREE.WebGLRenderer;
  readonly scena = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400);
  private compiti = new Set<Compito>();
  private daRendere = true;
  private programmato = false;
  private ultimo = 0;
  private conBagliore = false;
  continuo = false; // per le misure: rende ogni fotogramma
  suFotogramma: ((dtMs: number) => void) | null = null;
  // bagliore (bloom) solo su logo, finestre e luci ciano: soglia alta, metà risoluzione
  private composer: EffectComposer | null = null;
  /** dove si disegna la scena: il buffer del bagliore se c'è (shader diversi: niente tone mapping), altrimenti lo schermo */
  get bersaglioScena(): THREE.WebGLRenderTarget | null { return this.composer ? this.composer.readBuffer : null; }
  private bagliore: UnrealBloomPass | null = null;

  constructor(contenitore: HTMLElement, profilo: Profilo) {
    this.renderer = new THREE.WebGLRenderer({ antialias: profilo.antialias, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.AgXToneMapping;
    this.renderer.toneMappingExposure = 0.9;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.applicaProfilo(profilo);
    contenitore.appendChild(this.renderer.domElement);
    this.ridimensiona();
    addEventListener('resize', () => this.ridimensiona());
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.sveglia(); });
  }

  applicaProfilo(p: Profilo) {
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, p.dprMax));
    this.renderer.shadowMap.enabled = p.ombre;
    if (p.bagliore && !this.composer) {
      const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: p.antialias ? 4 : 0 });
      this.composer = new EffectComposer(this.renderer, rt);
      this.composer.addPass(new RenderPass(this.scena, this.camera));
      this.bagliore = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.32, 0.3, 1.0);
      this.composer.addPass(this.bagliore);
      this.composer.addPass(new OutputPass());
    }
    if (this.bagliore) this.bagliore.enabled = p.bagliore;
    this.conBagliore = p.bagliore;
    this.scena.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (m) m.needsUpdate = true;
    });
    this.richiediRender();
  }

  impostaDpr(dpr: number) {
    this.renderer.setPixelRatio(dpr);
    this.ridimensiona();
  }

  ridimensiona() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    if (this.composer) {
      this.composer.setPixelRatio(this.renderer.getPixelRatio());
      this.composer.setSize(w, h);
      this.bagliore?.resolution.set(w / 2, h / 2);
    }
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.richiediRender();
  }

  aggiungi(c: Compito) { this.compiti.add(c); this.sveglia(); }
  togli(c: Compito) { this.compiti.delete(c); }
  richiediRender() { this.daRendere = true; this.sveglia(); }

  /** sospeso: niente fotogrammi (un video aperto sopra la scena ha tutta la scheda video per sé) */
  private fermo = false;
  set sospeso(v: boolean) { this.fermo = v; if (!v) { this.ultimo = 0; this.richiediRender(); } }

  sveglia() {
    if (this.programmato || document.hidden || this.fermo) return;
    this.programmato = true;
    requestAnimationFrame((t) => this.fotogramma(t));
  }

  private fotogramma(t: number) {
    this.programmato = false;
    if (this.fermo) return;
    const dtMs = this.ultimo ? Math.min(t - this.ultimo, 100) : 16.7;
    this.ultimo = t;
    for (const c of [...this.compiti]) if (c(dtMs / 1000)) this.compiti.delete(c);
    const attivo = this.compiti.size > 0 || this.daRendere || this.continuo;
    if (attivo) {
      if (this.composer && this.conBagliore) this.composer.render();
      else this.renderer.render(this.scena, this.camera);
      this.daRendere = false;
      this.suFotogramma?.(dtMs);
    }
    if (this.compiti.size > 0 || this.continuo) this.sveglia();
    else this.ultimo = 0; // a riposo: niente fotogrammi, niente batteria
  }
}
