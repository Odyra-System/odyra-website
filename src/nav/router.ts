// Ogni stanza è una pagina vera: qui i link interni diventano viaggi della telecamera, senza ricaricare.
import { STANZE, stanzaDaPercorso, type IdStanza } from '../config/stanze';
import type { Regista } from '../camera/regista';

export class Router {
  private cache = new Map<string, Promise<Document>>();

  constructor(private regista: Regista) {
    document.addEventListener('click', (e) => {
      const a = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null;
      if (e.defaultPrevented) return; // già gestito (es. Prenota una call)
      if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      const url = new URL(a.href);
      if (url.origin !== location.origin) return;
      const id = stanzaDaPercorso(url.pathname);
      if (STANZE[id].percorso !== (url.pathname.endsWith('/') ? url.pathname : url.pathname + '/')) return;
      e.preventDefault();
      this.naviga(id, true);
    });
    addEventListener('popstate', () => this.naviga(stanzaDaPercorso(location.pathname), false));
    // precarica il testo delle altre stanze quando il browser è libero
    const idle = (cb: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(cb) : setTimeout(cb, 1500));
    idle(() => Object.values(STANZE).forEach((s) => void this.pagina(s.percorso)));
    this.segnaCorrente(stanzaDaPercorso(location.pathname));
  }

  naviga(id: IdStanza, aggiungiCronologia: boolean) {
    if (aggiungiCronologia && stanzaDaPercorso(location.pathname) !== id) history.pushState({ id }, '', STANZE[id].percorso);
    void this.aggiornaContenuto(id);
    void this.regista.vaiA(id);
  }

  private pagina(percorso: string) {
    let p = this.cache.get(percorso);
    if (!p) {
      p = fetch(percorso).then((r) => r.text()).then((t) => new DOMParser().parseFromString(t, 'text/html'));
      this.cache.set(percorso, p);
    }
    return p;
  }

  private async aggiornaContenuto(id: IdStanza) {
    this.segnaCorrente(id);
    try {
      const doc = await this.pagina(STANZE[id].percorso);
      const nuovo = doc.querySelector('main');
      const main = document.querySelector('main');
      if (nuovo && main) {
        main.innerHTML = nuovo.innerHTML; main.className = nuovo.className;
        if (nuovo.dataset.pannelli) main.dataset.pannelli = nuovo.dataset.pannelli; else delete main.dataset.pannelli;
      }
      document.title = doc.title;
      const d = doc.querySelector('meta[name="description"]')?.getAttribute('content');
      if (d) document.querySelector('meta[name="description"]')?.setAttribute('content', d);
      document.body.dataset.stanza = id;
    } catch { location.href = STANZE[id].percorso; } // senza rete: pagina normale
  }

  private segnaCorrente(id: IdStanza) {
    document.querySelectorAll<HTMLAnchorElement>('.destinazioni a').forEach((a) => {
      if (a.dataset.stanza === id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }
}
