// Profili grafici e adattamento in base ai tempi reali dei fotogrammi.
export type NomeProfilo = 'HIGH' | 'MEDIUM' | 'LOW';
export interface Profilo { nome: NomeProfilo; dprMax: number; ombre: boolean; antialias: boolean; bagliore: boolean; riflessi: boolean }

export const PROFILI: Record<NomeProfilo, Profilo> = {
  HIGH: { nome: 'HIGH', dprMax: 2, ombre: true, antialias: true, bagliore: true, riflessi: true },
  MEDIUM: { nome: 'MEDIUM', dprMax: 1.5, ombre: false, antialias: true, bagliore: true, riflessi: false },
  LOW: { nome: 'LOW', dprMax: 1, ombre: false, antialias: false, bagliore: false, riflessi: false },
};
const ORDINE: NomeProfilo[] = ['LOW', 'MEDIUM', 'HIGH'];

export function profiloIniziale(gl: WebGL2RenderingContext | null): Profilo {
  const q = new URLSearchParams(location.search).get('qualita')?.toUpperCase();
  if (q && q in PROFILI) return PROFILI[q as NomeProfilo];
  let gpu = '';
  if (gl) {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    gpu = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  }
  if (/swiftshader|llvmpipe|software/i.test(gpu)) return PROFILI.LOW;
  const telefono = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
  const memoria = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  if (memoria <= 2 || navigator.hardwareConcurrency <= 2) return PROFILI.LOW;
  if (telefono || memoria <= 4) return PROFILI.MEDIUM;
  return PROFILI.HIGH;
}

// Guarda i fotogrammi quando la scena si muove e scala la risoluzione prima di scendere di profilo.
export class Adattatore {
  private campioni: number[] = [];
  private lenti = 0;
  private veloci = 0;
  dpr: number;
  constructor(public profilo: Profilo, private suCambio: (p: Profilo, dpr: number) => void,
              private obiettivoMs = 1000 / 55) {
    this.dpr = Math.min(devicePixelRatio, profilo.dprMax);
  }
  campiona(dtMs: number) {
    // fotogrammi rallentati dal browser (scheda nascosta, finestra in secondo piano) non contano
    if (document.hidden || !document.hasFocus() || dtMs > 200) { this.campioni = []; return; }
    this.campioni.push(dtMs);
    if (this.campioni.length < 45) return;
    const ord = [...this.campioni].sort((a, b) => a - b);
    const p75 = ord[Math.floor(ord.length * 0.75)];
    this.campioni = [];
    if (p75 > this.obiettivoMs * 1.15) { this.lenti++; this.veloci = 0; }
    else if (p75 < this.obiettivoMs * 0.8) { this.veloci++; this.lenti = 0; }
    else { this.lenti = 0; this.veloci = 0; }
    if (this.lenti >= 2) { this.lenti = 0; this.scendi(); }
    if (this.veloci >= 6) { this.veloci = 0; this.sali(); }
  }
  private scendi() {
    if (this.dpr > 1) { this.dpr = Math.max(1, this.dpr - 0.25); }
    else {
      const i = ORDINE.indexOf(this.profilo.nome);
      if (i > 0) { this.profilo = PROFILI[ORDINE[i - 1]]; }
      else if (this.dpr > 0.75) { this.dpr -= 0.125; }
      else return;
    }
    this.suCambio(this.profilo, this.dpr);
  }
  private sali() {
    const max = Math.min(devicePixelRatio, this.profilo.dprMax);
    if (this.dpr < max) { this.dpr = Math.min(max, this.dpr + 0.25); this.suCambio(this.profilo, this.dpr); }
  }
}
