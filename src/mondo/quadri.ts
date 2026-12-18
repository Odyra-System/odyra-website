// Quadri della galleria (piano Casi): pannelli disegnati nel codice, così i casi si aggiornano
// senza tornare in Blender. Si appoggiano davanti alle tele vuote del modello.
import * as THREE from 'three';

export interface Quadro {
  pos: [number, number, number];  // centro, coordinate della scena (three)
  rotY: number;                   // verso cui guarda
  w: number; h: number;           // misure in metri
  occhiello?: string; titolo?: string; testo?: string; cifra?: string; nota?: string;
  logo?: string; sfondo?: string; // quadro con solo il logo (stringa vuota = tela pulita, senza scritte)
}

function carica(src: string) {
  return new Promise<HTMLImageElement>((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
}

async function telaLogo(q: Quadro) {
  const W = 1024, H = Math.round(1024 * q.h / q.w);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = q.sfondo ?? '#ffffff'; g.fillRect(0, 0, W, H);
  if (q.logo) try {
    const i = await carica(q.logo);
    const s = Math.min((W * 0.78) / i.width, (H * 0.72) / i.height);
    const w = i.width * s, h = i.height * s;
    g.imageSmoothingQuality = 'high';
    g.drawImage(i, (W - w) / 2, (H - h) / 2, w, h);
  } catch { /* logo mancante: resta il fondo */ }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function avvolgi(g: CanvasRenderingContext2D, testo: string, x: number, y: number, max: number, riga: number) {
  let r = '';
  for (const p of testo.split(' ')) {
    const prova = r ? r + ' ' + p : p;
    if (g.measureText(prova).width > max && r) { g.fillText(r, x, y); y += riga; r = p; } else r = prova;
  }
  if (r) g.fillText(r, x, y);
  return y + riga;
}

function tela(q: Quadro) {
  const W = 1024, H = Math.round(1024 * q.h / q.w);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#0a1f45'); grad.addColorStop(1, '#040d1f');
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(92,203,240,0.5)'; g.lineWidth = 4; g.strokeRect(28, 28, W - 56, H - 56);
  const m = 80;
  g.fillStyle = '#5CCBF0'; g.font = '700 30px Manrope, sans-serif';
  g.fillText((q.occhiello ?? '').toUpperCase().split('').join(' '), m, m + 40);
  g.fillStyle = '#ffffff'; g.font = '800 76px Manrope, sans-serif';
  let y = avvolgi(g, q.titolo ?? '', m, m + 140, W - 2 * m, 84);
  g.fillStyle = 'rgba(230,240,255,0.85)'; g.font = '500 36px Manrope, sans-serif';
  y = avvolgi(g, q.testo ?? '', m, y + 20, W - 2 * m, 48);
  if (q.cifra) {
    g.fillStyle = '#5CCBF0'; g.fillRect(m, H - m - 120, 4, 90);
    g.fillStyle = '#ffffff'; g.font = '800 64px Manrope, sans-serif'; g.fillText(q.cifra, m + 26, H - m - 60);
    if (q.nota) { g.fillStyle = 'rgba(230,240,255,0.75)'; g.font = '500 28px Manrope, sans-serif'; g.fillText(q.nota, m + 26, H - m - 18); }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export async function aggiungiQuadri(g: THREE.Object3D, quadri: Quadro[]) {
  await document.fonts?.ready; // Manrope è self-hosted: aspettarla, o il primo disegno usa il carattere di riserva
  for (const q of quadri) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(q.w, q.h), new THREE.MeshBasicMaterial({ map: q.logo !== undefined ? await telaLogo(q) : tela(q), color: q.logo !== undefined ? 0xd8dee8 : 0xb8c4d6 }));
    m.position.set(...q.pos); m.rotation.y = q.rotY; m.name = 'quadro';
    m.translateZ(0.03); // un soffio davanti alla tela cotta, che ha le scritte vecchie
    g.add(m);
  }
}
