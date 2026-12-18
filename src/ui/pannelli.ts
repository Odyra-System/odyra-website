// Pannelli a sezioni di un piano (oggi la reception): uno alla volta, con numero grande, barra a tratti
// e «poi: …». Li scorre il visitatore (frecce, tastiera) o l'agente vocale (mostraSezione).
// L'HTML della pagina ha già tutte le sezioni in chiaro: senza JavaScript si leggono una sotto l'altra.

let indice = 0;
let aperti = false; // «Leggi tutto»: tutte le sezioni una sotto l'altra, da scorrere

function main(): HTMLElement | null {
  return document.querySelector<HTMLElement>('main[data-pannelli]');
}
function sezioni(): HTMLElement[] {
  return [...(main()?.querySelectorAll<HTMLElement>('.sezione') ?? [])];
}

function disegna() {
  const m = main(); if (!m) return;
  const s = sezioni(); if (!s.length) return;
  const testa = m.querySelector<HTMLElement>('.pannelli-testa');
  if (!testa) return; // pannelli non ancora montati
  indice = Math.max(0, Math.min(indice, s.length - 1));
  s.forEach((el, i) => { el.hidden = !aperti && i !== indice; });
  m.classList.toggle('aperti', aperti);
  document.body.classList.toggle('pannelli-aperti', aperti);
  const tutto = m.querySelector<HTMLButtonElement>('.pannelli-tutto');
  if (tutto) { tutto.textContent = aperti ? 'Chiudi' : 'Leggi tutto'; tutto.setAttribute('aria-expanded', String(aperti)); }
  const nome = (el?: HTMLElement) => el?.querySelector('h2')?.textContent?.replace(/\.$/, '') ?? '';
  testa.querySelector('.pannelli-num')!.textContent = String(indice + 1).padStart(2, '0');
  // i tratti sono bottoni: si salta a una sezione con un clic
  testa.querySelector('.pannelli-tratti')!.innerHTML = s.map((el, i) =>
    `<button type="button" class="${i === indice ? 'on' : ''}" data-i="${i}" aria-label="Sezione ${i + 1}: ${(el.querySelector('h2')?.textContent ?? '').replace(/"/g, '')}"></button>`).join('');
  const dopo = s[indice + 1];
  testa.querySelector('.pannelli-nome')!.innerHTML =
    `${nome(s[indice]).toUpperCase()}${dopo ? ` <em>· poi: ${nome(dopo)}</em>` : ''}`;
  m.querySelector<HTMLButtonElement>('.pannelli-indietro')!.disabled = indice === 0;
  m.querySelector<HTMLButtonElement>('.pannelli-avanti')!.disabled = indice === s.length - 1;
  m.dataset.sezione = s[indice].dataset.sezione;
}

export function montaPannelli() {
  const m = main();
  if (!m || m.querySelector('.pannelli-testa')) return;
  m.insertAdjacentHTML('afterbegin', `
    <div class="pannelli-testa"><span class="pannelli-num">01</span>
      <span class="pannelli-cap"><span class="pannelli-tratti"></span><span class="pannelli-nome"></span></span></div>`);
  m.insertAdjacentHTML('beforeend', `
    <div class="pannelli-frecce">
      <button type="button" class="pannelli-tutto" aria-expanded="false">Leggi tutto</button>
      <button type="button" class="pannelli-indietro" aria-label="Sezione precedente">←</button>
      <button type="button" class="pannelli-avanti" aria-label="Sezione successiva">→</button></div>`);
  m.querySelector('.pannelli-indietro')!.addEventListener('click', () => { indice--; disegna(); });
  m.querySelector('.pannelli-avanti')!.addEventListener('click', () => { indice++; disegna(); });
  m.querySelector('.pannelli-tutto')!.addEventListener('click', () => { aperti = !aperti; disegna(); if (!aperti) m.scrollTop = 0; });
  m.querySelector('.pannelli-tratti')!.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button[data-i]');
    if (b) { indice = Number(b.dataset.i); if (aperti) vaiA(indice); else disegna(); }
  });
  // telefono: si scorre col dito, a destra e a sinistra
  let x0 = 0;
  m.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  m.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - x0;
    if (aperti || Math.abs(dx) < 50) return;
    indice += dx < 0 ? 1 : -1; disegna();
  });
  m.setAttribute('aria-live', 'polite');
  indice = 0;
  aperti = false;
  disegna();
}

function vaiA(i: number) {
  sezioni()[i]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** Porta il pannello alla sezione con quell'id. Falso se la sezione non c'è in questa pagina. */
export function mostraSezione(id: string): boolean {
  const i = sezioni().findIndex((el) => el.dataset.sezione === id);
  if (i < 0) return false;
  indice = i; disegna();
  if (aperti) vaiA(i); // pannello aperto: l'agente lo porta alla sezione di cui parla
  return true;
}

addEventListener('keydown', (e) => {
  if (!main() || e.target instanceof HTMLInputElement) return;
  if (e.key === 'ArrowRight') { indice++; disegna(); }
  if (e.key === 'ArrowLeft') { indice--; disegna(); }
});
