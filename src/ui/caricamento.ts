// Schermata di caricamento: copre la scena finché il 3D della prima inquadratura non è pronto
// (modelli scaricati, shader compilati, primo fotogramma disegnato). Poi sparisce in dissolvenza.
// Senza 3D (WebGL assente, ?senza3d, errore) si toglie subito: i pannelli funzionano lo stesso.
import * as THREE from 'three';

const velo = document.getElementById('caricamento');
const barra = velo?.querySelector<HTMLElement>('.car-barra i');
const pct = velo?.querySelector<HTMLElement>('.car-pct');
let mostrato = 0;
let chiuso = false;

function disegna(v: number) {
  const n = Math.max(mostrato, Math.min(100, Math.round(v)));
  if (n === mostrato) return;
  mostrato = n;
  if (barra) barra.style.transform = `scaleX(${n / 100})`;
  if (pct) pct.textContent = `${n}%`;
}

// i file passano dal gestore di three (GLB, texture): fino al 90%, il resto è compilazione e primo disegno
THREE.DefaultLoadingManager.onProgress = (_url, caricati, totali) => {
  if (!chiuso && totali > 0) disegna(8 + (caricati / totali) * 82);
};

export function avanzamento(v: number) { if (!chiuso) disegna(v); }

export function chiudiCaricamento(subito = false) {
  if (!velo || chiuso) return;
  chiuso = true;
  disegna(100);
  if (subito) { velo.remove(); return; }
  // due fotogrammi: il primo disegno della scena è già sullo schermo quando il velo si apre
  requestAnimationFrame(() => requestAnimationFrame(() => {
    velo.classList.add('chiuso');
    setTimeout(() => velo.remove(), 700);
  }));
}

// rete lentissima o qualcosa di bloccato: dopo 40 s si entra comunque
setTimeout(() => chiudiCaricamento(), 40000);
disegna(3);
