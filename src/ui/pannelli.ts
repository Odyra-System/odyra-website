// Pannelli a sezioni di un piano (oggi la reception): uno alla volta, con numero grande, barra a tratti
// e «poi: …». Li scorre il visitatore (frecce, tastiera) o l'agente vocale (mostraSezione).
// L'HTML della pagina ha già tutte le sezioni in chiaro: senza JavaScript si leggono una sotto l'altra.

let indice = 0;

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
  s.forEach((el, i) => { el.hidden = i !== indice; });
  const nome = (el?: HTMLElement) => el?.querySelector('h2')?.textContent?.replace(/\.$/, '') ?? '';
  testa.querySelector('.pannelli-num')!.textContent = String(indice + 1).padStart(2, '0');
  testa.querySelector('.pannelli-tratti')!.innerHTML = s.map((_, i) => `<i class="${i === indice ? 'on' : ''}"></i>`).join('');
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
    <div class="pannelli-testa" aria-hidden="true"><span class="pannelli-num">01</span>
      <span class="pannelli-cap"><span class="pannelli-tratti"></span><span class="pannelli-nome"></span></span></div>`);
  m.insertAdjacentHTML('beforeend', `
    <div class="pannelli-frecce">
      <button type="button" class="pannelli-indietro" aria-label="Sezione precedente">←</button>
      <button type="button" class="pannelli-avanti" aria-label="Sezione successiva">→</button></div>`);
  m.querySelector('.pannelli-indietro')!.addEventListener('click', () => { indice--; disegna(); });
  m.querySelector('.pannelli-avanti')!.addEventListener('click', () => { indice++; disegna(); });
  m.setAttribute('aria-live', 'polite');
  indice = 0;
  disegna();
}

/** Porta il pannello alla sezione con quell'id. Falso se la sezione non c'è in questa pagina. */
export function mostraSezione(id: string): boolean {
  const i = sezioni().findIndex((el) => el.dataset.sezione === id);
  if (i < 0) return false;
  indice = i; disegna();
  return true;
}

addEventListener('keydown', (e) => {
  if (!main() || e.target instanceof HTMLInputElement) return;
  if (e.key === 'ArrowRight') { indice++; disegna(); }
  if (e.key === 'ArrowLeft') { indice--; disegna(); }
});
