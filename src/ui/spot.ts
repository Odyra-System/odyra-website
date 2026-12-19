// Video della sede, in un pannello di vetro sopra la scena, con l'audio.
// Raccolte: in reception e a Partner (schermo 3D) i video per pubblico (software house, catene),
// a Soluzioni le demo per settore.
// Un settore nuovo = una riga in VIDEO e il suo id in RACCOLTE.casi, più i file in public/video/spot/.
// Il file si scarica solo quando qualcuno lo apre (preload="none"); chiudendo si ferma.
export interface Video { titolo: string; etichetta: string; src: string; poster: string }

const file = (id: string) => ({ src: `/video/spot/${id}.mp4`, poster: `/video/spot/${id}-poster.webp` });

export const VIDEO: Record<string, Video> = {
  'software-house': { titolo: 'Odyra per le software house', etichetta: 'Sono una software house', ...file('software-house') },
  catene: { titolo: 'Odyra per le aziende con più sedi', etichetta: 'Ho un\'azienda con più sedi', ...file('catene') },
  beauty: { titolo: 'Beauty: tre casi, dal vivo', etichetta: 'Beauty', ...file('beauty') },
  fisioterapia: { titolo: 'Fisioterapia e poliambulatori: tre casi, dal vivo', etichetta: 'Fisioterapia e poliambulatori', ...file('fisioterapia') },
  veterinario: { titolo: 'Veterinario: tre casi, dal vivo', etichetta: 'Veterinario', ...file('veterinario') },
  dentale: { titolo: 'Dentale: tre casi, dal vivo', etichetta: 'Dentale', ...file('dentale') },
  automotive: { titolo: 'Automotive: tre casi, dal vivo', etichetta: 'Automotive', ...file('automotive') },
};

export const RACCOLTE: Record<string, { titolo: string; domanda: string; video: string[] }> = {
  reception: { titolo: 'Odyra in un video', domanda: 'Chi sei?', video: ['software-house', 'catene'] },
  partner: { titolo: 'Odyra in un video', domanda: 'Chi sei?', video: ['software-house', 'catene'] },
  soluzioni: { titolo: 'Le demo per settore', domanda: 'Scegli il settore', video: ['beauty', 'fisioterapia', 'veterinario', 'dentale', 'automotive'] },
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
    <div class="spot-scelta" hidden></div>
    <div class="spot-video" hidden><video controls playsinline preload="none"></video></div>`;
  document.body.appendChild(d);
  const v = d.querySelector('video')!;
  d.querySelector('.prenota-chiudi')!.addEventListener('click', () => d.close());
  d.addEventListener('click', (e) => {
    if (e.target === d) { d.close(); return; }
    const b = (e.target as Element).closest?.<HTMLElement>('[data-video-scelto]');
    if (b) riproduci(b.dataset.videoScelto ?? '');
  });
  d.addEventListener('close', () => { v.pause(); spotAperto = false; });
  return d;
}

function riproduci(id: string): boolean {
  const s = VIDEO[id];
  if (!s || !dialogo) return false;
  const v = dialogo.querySelector('video')!;
  dialogo.querySelector('#spot-titolo')!.textContent = s.titolo;
  dialogo.querySelector<HTMLElement>('.spot-scelta')!.hidden = true;
  dialogo.querySelector<HTMLElement>('.spot-video')!.hidden = false;
  if (!v.src.endsWith(s.src)) { v.poster = s.poster; v.src = s.src; }
  void v.play().catch(() => {}); // aperto da un clic o dalla voce: l'audio è consentito
  return true;
}

function apri() {
  dialogo ??= monta();
  spotAperto = true;
  if (!dialogo.open) dialogo.showModal();
}

/**
 * Apre i video del piano. Con `id` parte quel video; senza, se la raccolta ne ha uno solo parte quello,
 * altrimenti si sceglie. false se il piano non ha video o l'id non è della sua raccolta.
 */
export function apriSpot(piano: string, id?: string): boolean {
  const r = RACCOLTE[piano];
  if (!r) return false;
  if (id && !r.video.includes(id)) return false;
  apri();
  if (id || r.video.length === 1) return riproduci(id ?? r.video[0]);
  const d = dialogo!;
  d.querySelector('video')!.pause();
  d.querySelector('#spot-titolo')!.textContent = r.domanda;
  d.querySelector<HTMLElement>('.spot-video')!.hidden = true;
  const scelta = d.querySelector<HTMLElement>('.spot-scelta')!;
  scelta.hidden = false;
  scelta.replaceChildren(...r.video.map((vid) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'spot-carta'; b.dataset.videoScelto = vid;
    const img = document.createElement('img'); img.src = VIDEO[vid].poster; img.alt = '';
    const t = document.createElement('span'); t.textContent = VIDEO[vid].etichetta;
    b.append(img, t);
    return b;
  }));
  return true;
}

export function montaSpot() {
  document.addEventListener('click', (e) => {
    const b = (e.target as Element).closest?.<HTMLElement>('[data-spot]');
    if (!b) return;
    e.preventDefault();
    apriSpot(b.dataset.spot ?? '', b.dataset.video || undefined);
  });
}
