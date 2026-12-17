// Ascensore: modello di Blender (public/modelli/ascensore.glb). La cabina resta ferma nel mondo:
// mentre le porte sono chiuse si cambia il piano intorno. Il display mostra il piano e la direzione.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

class Display {
  readonly tela = document.createElement('canvas');
  readonly tex: THREE.CanvasTexture;
  constructor() {
    this.tela.width = 128; this.tela.height = 52;
    this.tex = new THREE.CanvasTexture(this.tela);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.flipY = false; // come le texture glTF: senza, i numeri escono capovolti
    this.disegna(0, 0);
  }
  disegna(piano: number, verso: -1 | 0 | 1) {
    const g = this.tela.getContext('2d')!;
    g.fillStyle = '#04101f'; g.fillRect(0, 0, 128, 52);
    g.fillStyle = '#5CCBF0';
    g.font = '600 38px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(piano), 78, 28);
    if (verso) {
      g.beginPath();
      const y = verso > 0 ? 14 : 38, d = verso > 0 ? 1 : -1;
      g.moveTo(30, y); g.lineTo(42, y + 22 * d); g.lineTo(18, y + 22 * d); g.closePath(); g.fill();
    }
    this.tex.needsUpdate = true;
  }
}

export class Ascensore {
  readonly gruppo = new THREE.Group();
  readonly porte: THREE.Object3D[] = [];
  private display = new Display();
  private piano = 0;

  static async crea() {
    const a = new Ascensore();
    const s = (await new GLTFLoader().loadAsync('/modelli/ascensore.glb')).scene;
    s.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.receiveShadow = true;
      const mats = (Array.isArray(m.material) ? m.material : [m.material]) as THREE.MeshStandardMaterial[];
      for (const mat of mats) {
        if (mat.name === 'luce_ciano') { mat.emissive.set(0x5ccbf0); mat.emissiveIntensity = 1.1; }
        if (mat.name === 'luce_bianca') { mat.emissive.set(0xeaf4ff); mat.emissiveIntensity = 0.7; }
        // acciaio spazzolato per portale, porte e pulsantiera; cabina blu notte (concept 17/12)
        if (['ceramica', 'porte', 'acciaio'].includes(mat.name)) { mat.color.set(0xc4cad3); mat.metalness = 1; mat.roughness = 0.3; mat.envMapIntensity = 0.55; }
        if (mat.name === 'cabina_pannelli') { mat.color.set(0x111d31); mat.roughness = 0.4; mat.metalness = 0.3; }
        if (mat.name === 'display') { mat.emissive.set(0xffffff); mat.emissiveMap = a.display.tex; mat.emissiveIntensity = 1.3; }
      }
    });
    for (const n of ['porta_s', 'porta_d']) {
      const p = s.getObjectByName(n)!;
      p.userData.chiusa = p.position.x; p.userData.aperta = p.position.x * 3; // ±0.55 → ±1.65
      a.porte.push(p);
    }
    a.gruppo.add(s);
    const luce = new THREE.PointLight(0xdff6ff, 2.5, 5, 2);
    luce.position.set(0, 2.3, -8.6);
    a.gruppo.add(luce);
    a.gruppo.name = 'ascensore';
    a.imposta(1);
    return a;
  }

  // 0 = chiuse, 1 = aperte
  imposta(t: number) { impostaPorte(this.porte, t); }

  // display: piano attuale, con la freccia se si sta andando altrove
  indica(piano: number, meta?: number) {
    this.piano = piano;
    this.display.disegna(piano, meta === undefined || meta === piano ? 0 : meta > piano ? 1 : -1);
  }
  get pianoMostrato() { return this.piano; }
}

export function impostaPorte(porte: THREE.Object3D[], t: number) {
  for (const p of porte) p.position.x = THREE.MathUtils.lerp(p.userData.chiusa, p.userData.aperta, t);
}
