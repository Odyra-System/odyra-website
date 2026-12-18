// Video dei piani: un pannello di vetro sopra la sede con il video completo e l'audio.
// Il file si scarica solo quando qualcuno lo apre (preload="none"); chiudendo si ferma.
export const SPOT: Record<string, { src: string; poster: string; titolo: string }> = {
  soluzioni: { src: '/video/spot/soluzioni.mp4', poster: '/video/spot/soluzioni-poster.webp', titolo: 'Odyra per le catene' },
  partner: { src: '/video/spot/partner.mp4', poster: '/video/spot/partner-poster.webp', titolo: 'Odyra per le software house' },
  casi: { src: '/video/spot/casi.mp4', poster: '/video/spot/casi-poster.webp', titolo: 'Tre casi, dal vivo' },
};

let dialogo: HTMLDialogElement | null = null;
export let spotAperto = false;

function monta() {
  const d = document.createElement('dialog');
  d.className = 'prenota spot';
  d.setAttribute('aria-labelledby', 'spot-titolo');
  d.innerHTML = `
    <div class="prenota-testa">
      <div><p class="occhiello">Video</p><h2 id="spot-titolo"></h2></div>
      <button type="button" class="prenota-chiudi" aria-label="Chiudi">✕</button>
    </div>
    <div class="spot-video"><video controls playsinline preload="none"></video></div>`;
  document.body.appendChild(d);
  const v = d.querySelector('video')!;
  d.querySelector('.prenota-chiudi')!.addEventListener('click', () => d.close());
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  d.addEventListener('close', () => { v.pause(); spotAperto = false; });
  return d;
}

/** Apre il video del piano; false se quel piano non ne ha uno. */
export function apriSpot(piano: string): boolean {
  const s = SPOT[piano];
  if (!s) return false;
  dialogo ??= monta();
  const v = dialogo.querySelector('video')!;
  dialogo.querySelector('#spot-titolo')!.textContent = s.titolo;
  if (!v.src.endsWith(s.src)) { v.poster = s.poster; v.src = s.src; }
  spotAperto = true;
  dialogo.showModal();
  void v.play().catch(() => {}); // aperto da un clic o dalla voce: l'audio è consentito
  return true;
}

export function montaSpot() {
  document.addEventListener('click', (e) => {
    const b = (e.target as Element).closest?.<HTMLElement>('[data-spot]');
    if (!b) return;
    e.preventDefault();
    apriSpot(b.dataset.spot ?? '');
  });
}
