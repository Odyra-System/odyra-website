// Il fumetto di Vera: si presenta anche a chi non può parlare, con due risposte a portata di clic.
import { mostraSezione } from './pannelli';

export const SALUTO = "Benvenuto nell'ufficio virtuale di Odyra. Sono Vera e ti guiderò nel percorso. Vuoi scoprire di più su di noi?";

let el: HTMLElement | null = null;

export function montaFumetto() {
  if (el) return;
  el = document.createElement('aside');
  el.className = 'fumetto';
  el.setAttribute('aria-label', 'Vera, assistente AI');
  el.innerHTML = `<p class="fumetto-nome">VERA · ASSISTENTE AI</p><p class="fumetto-testo"></p>
    <div class="fumetto-scelte"><button type="button" data-scelta="racconta">Sì, raccontami</button>
    <button type="button" data-scelta="piani">Portami ai piani</button></div>`;
  document.body.appendChild(el);
  dici(SALUTO);
  el.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('[data-scelta]');
    if (!b) return;
    if (b.dataset.scelta === 'racconta') {
      mostraSezione('voce');
      dici('Partiamo da qui: la voce è la nuova interfaccia. Scorri con le frecce, oppure premi «Parla con me» e te lo racconto a voce.', false);
    } else {
      mostraSezione('piani');
      dici('Ecco i quattro piani. Scegline uno dal menu in alto e ti ci porto.', false);
    }
  });
}

/** Il fumetto passa al robot del piano: nome in alto e una presentazione breve. */
export function nome(chi: string) {
  if (!el) return;
  el.querySelector('.fumetto-nome')!.textContent = `${chi.toUpperCase()} · ASSISTENTE AI`;
  el.setAttribute('aria-label', `${chi}, assistente AI`);
}

export function presenta(chi: string, saluto?: string) {
  if (!el) return;
  nome(chi);
  if (chi === 'Vera') dici(saluto ?? SALUTO);
  else dici(saluto ?? `Ciao, sono ${chi}. Premi «Parla con me» o scrivimi una domanda.`, false);
}

/** Cambia il testo del fumetto; con scelte=false nasconde i bottoni. */
export function dici(testo: string, scelte = true) {
  if (!el) return;
  el.querySelector('.fumetto-testo')!.textContent = testo;
  el.querySelector<HTMLElement>('.fumetto-scelte')!.hidden = !scelte;
}
