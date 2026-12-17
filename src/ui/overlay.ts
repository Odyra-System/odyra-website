import { STANZE } from '../config/stanze';
// Elementi HTML sopra la scena: salta, indicatore del piano, velo per i tagli, misure.
export class Overlay {
  private bottoneSalta = document.createElement('button');
  private piano = document.createElement('div');
  private veloEl = document.createElement('div');
  readonly misure = document.createElement('div');
  suSalta: (() => void) | null = null;

  constructor() {
    this.bottoneSalta.className = 'salta';
    this.bottoneSalta.type = 'button';
    this.bottoneSalta.innerHTML = 'Salta <span aria-hidden="true">→</span>';
    this.bottoneSalta.hidden = true;
    this.bottoneSalta.addEventListener('click', () => this.suSalta?.());
    this.piano.className = 'piano'; this.piano.hidden = true;
    this.piano.setAttribute('role', 'status'); this.piano.setAttribute('aria-live', 'polite');
    this.veloEl.className = 'velo';
    this.misure.className = 'misure';
    this.misure.hidden = !new URLSearchParams(location.search).has('misure');
    document.body.append(this.bottoneSalta, this.piano, this.veloEl, this.misure);
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.suSalta?.();
      if (e.key === 'm' && !(e.target instanceof HTMLInputElement)) this.misure.hidden = !this.misure.hidden;
    });
  }

  inViaggio(si: boolean) {
    document.body.classList.toggle('in-viaggio', si);
    this.bottoneSalta.hidden = !si;
  }

  mostraPiano(n: number) {
    const nome = Object.values(STANZE).find((s) => s.piano === n && s.id !== 'esterno')?.etichetta ?? '';
    const titolo = n === 0 ? 'Reception' : nome;
    this.piano.innerHTML = `<p class="occhiello">Piano ${String(n).padStart(2, '0')}</p><b>${titolo}</b><span class="barra"><i></i></span>`;
    this.piano.hidden = false;
  }
  pianoLento() {
    if (!this.piano.hidden) this.piano.insertAdjacentHTML('beforeend', '<small>Sto preparando il piano…</small>');
  }
  nascondiPiano() { this.piano.hidden = true; }

  velo(si: boolean): Promise<void> {
    this.veloEl.classList.toggle('attivo', si);
    return new Promise((r) => setTimeout(r, 220));
  }
}
