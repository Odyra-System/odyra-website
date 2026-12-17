// Schermi animati: una texture disegnata nel codice e aggiornata a 30 fotogrammi al secondo.
// «rete»: nodi e flussi di dati (piano tecnologia). «voce»: onda della voce (experience room).
import * as THREE from 'three';

export class Schermo {
  readonly tela = document.createElement('canvas');
  readonly tex: THREE.CanvasTexture;
  private t = 0;
  private accum = 0;
  private nodi: { x: number; y: number }[] = [];

  constructor(readonly tipo: 'rete' | 'voce', w = 1024, h = 256) {
    this.tela.width = w; this.tela.height = h;
    this.tex = new THREE.CanvasTexture(this.tela);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.flipY = false; // come le texture glTF: le UV di Blender sono già nel verso giusto
    let seme = 11;
    const caso = () => ((seme = (seme * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 26; i++) this.nodi.push({ x: 40 + caso() * (w - 80), y: 30 + caso() * (h - 60) });
    this.disegna();
  }

  passo(dt: number) {
    this.t += dt; this.accum += dt;
    if (this.accum < 1 / 30) return;
    this.accum = 0;
    this.disegna();
  }

  private disegna() {
    const g = this.tela.getContext('2d')!;
    const { width: w, height: h } = this.tela;
    g.fillStyle = '#020a18'; g.fillRect(0, 0, w, h);
    if (this.tipo === 'rete') {
      // linee tra i nodi vicini, impulsi che le percorrono
      g.lineWidth = 1.5;
      this.nodi.forEach((a, i) => this.nodi.forEach((b, j) => {
        if (j <= i) return;
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d > 210) return;
        g.strokeStyle = 'rgba(92,203,240,0.22)';
        g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
        const p = ((this.t * 0.35 + (i * 7 + j * 3) * 0.13) % 1);
        g.fillStyle = 'rgba(168,230,249,0.95)';
        g.beginPath(); g.arc(a.x + (b.x - a.x) * p, a.y + (b.y - a.y) * p, 2.6, 0, Math.PI * 2); g.fill();
      }));
      for (const [i, n] of this.nodi.entries()) {
        const r = 5 + 2 * Math.sin(this.t * 2 + i);
        g.fillStyle = i % 5 === 0 ? '#F3E3CC' : '#5CCBF0';
        g.beginPath(); g.arc(n.x, n.y, r, 0, Math.PI * 2); g.fill();
      }
    } else {
      // onda della voce: barre che respirano al centro
      const barre = 96, bw = w / barre;
      for (let i = 0; i < barre; i++) {
        const x = i / barre - 0.5;
        const inv = Math.exp(-x * x * 9);
        const a = inv * (0.25 + 0.75 * Math.abs(Math.sin(this.t * 3.1 + i * 0.37) * Math.sin(this.t * 1.7 + i * 0.11)));
        const bh = Math.max(4, a * h * 0.8);
        g.fillStyle = `rgba(92,203,240,${0.35 + 0.65 * inv})`;
        g.fillRect(i * bw + 2, (h - bh) / 2, bw - 4, bh);
      }
    }
    this.tex.needsUpdate = true;
  }
}
