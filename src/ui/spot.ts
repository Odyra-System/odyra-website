// Video della sede, in un pannello di vetro sopra la scena, con l'audio.
// Raccolte: in reception e a Partner (schermo 3D) i video per pubblico (software house, catene),
// a Soluzioni le demo per settore.
// Un settore nuovo = una riga in VIDEO e il suo id in RACCOLTE.casi, più i file in public/video/spot/.
// Il video intero arriva in streaming adattivo (HLS) da Cloudflare Stream: originali 1080p, il lettore
// sceglie la qualità in base alla rete. Safari e iPhone leggono HLS da soli, gli altri con hls.js,
// caricato solo alla prima apertura. Se lo streaming non parte resta il file locale 720p.
// Chiudendo si ferma.
export interface Video { titolo: string; etichetta: string; src: string; poster: string; stream?: string }

const STREAM = 'https://customer-v79d0vmd54o9l0yp.cloudflarestream.com';
const file = (id: string, stream?: string) => ({ src: `/video/spot/${id}.mp4`, poster: `/video/spot/${id}-poster.webp`, stream });

export const VIDEO: Record<string, Video> = {
  'software-house': { titolo: 'Odyra per le software house', etichetta: 'Sono una software house', ...file('software-house', 'deb4eda6bd4354da6b82280f11050db8') },
  catene: { titolo: 'Odyra per le aziende con più sedi', etichetta: 'Ho un\'azienda con più sedi', ...file('catene', 'd64ffc62ac3d1a568b474726cedaba8b') },
  beauty: { titolo: 'Beauty: tre casi, dal vivo', etichetta: 'Beauty', ...file('beauty', '6634ddebf5be5206e8cd30b2afca889f') },
  fisioterapia: { titolo: 'Fisioterapia e poliambulatori: tre casi, dal vivo', etichetta: 'Fisioterapia e poliambulatori', ...file('fisioterapia', '4270588bbe01bddd4f5ba6df8d084618') },
  veterinario: { titolo: 'Veterinario: tre casi, dal vivo', etichetta: 'Veterinario', ...file('veterinario', '06e61cd160bef36cb1eb7eb75534a817') },
  dentale: { titolo: 'Dentale: tre casi, dal vivo', etichetta: 'Dentale', ...file('dentale', 'edbc13d5b649cc01440889ebc94b1ed4') },
  automotive: { titolo: 'Automotive: tre casi, dal vivo', etichetta: 'Automotive', ...file('automotive', '8ebbd3a5ce7fc6511a3e2065fd283983') },
};

export const RACCOLTE: Record<string, { titolo: string; domanda: string; video: string[] }> = {
  reception: { titolo: 'Odyra in un video', domanda: 'Chi sei?', video: ['software-house', 'catene'] },
  partner: { titolo: 'Odyra in un video', domanda: 'Chi sei?', video: ['software-house', 'catene'] },
  soluzioni: { titolo: 'Le demo per settore', domanda: 'Scegli il settore', video: ['beauty', 'fisioterapia', 'veterinario', 'dentale', 'automotive'] },
};

let dialogo: HTMLDialogElement | null = null;
let hls: { destroy(): void } | null = null;
export let spotAperto = false;
/** chi deve sapere che un video è aperto o chiuso (main.ts: ferma il 3D e zittisce l'assistente) */
export const ascoltatoriSpot: ((aperto: boolean) => void)[] = [];
const avvisa = (aperto: boolean) => { for (const f of ascoltatoriSpot) f(aperto); };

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
  d.addEventListener('close', () => { v.pause(); spotAperto = false; avvisa(false); });
  v.addEventListener('error', () => { // streaming non raggiungibile: file locale
    const s = VIDEO[v.dataset.video ?? ''];
    if (s && v.dataset.sorgente === 'stream') carica(v, s, false);
  });
  return d;
}

function riproduci(id: string): boolean {
  const s = VIDEO[id];
  if (!s || !dialogo) return false;
  const v = dialogo.querySelector('video')!;
  dialogo.querySelector('#spot-titolo')!.textContent = s.titolo;
  dialogo.querySelector<HTMLElement>('.spot-scelta')!.hidden = true;
  dialogo.querySelector<HTMLElement>('.spot-video')!.hidden = false;
  if (v.dataset.video !== id) { v.dataset.video = id; v.poster = s.poster; carica(v, s, !!s.stream); }
  else void v.play().catch(() => {});
  return true;
}

function carica(v: HTMLVideoElement, s: Video, streaming: boolean) {
  hls?.destroy(); hls = null;
  v.removeAttribute('src');
  const parti = () => void v.play().catch(() => {}); // aperto da un clic o dalla voce: l'audio è consentito
  const id = v.dataset.video;
  if (!streaming || !s.stream || new URLSearchParams(location.search).has('senzastream')) {
    v.dataset.sorgente = 'file'; v.src = s.src; parti(); return;
  }
  v.dataset.sorgente = 'stream';
  const url = `${STREAM}/${s.stream}/manifest/video.m3u8`;
  // Dove c'è MSE (PC, Android) si usa hls.js: il lettore HLS nativo di Chrome, provato il 19/12 sul PC
  // di Riccardo, restava a 240p e perdeva 36 fotogrammi su 56. Il nativo solo dove manca MSE (iPhone).
  import('hls.js').then(({ default: Hls }) => {
    if (v.dataset.video !== id) return; // nel frattempo è stato scelto un altro video
    if (!Hls.isSupported()) {
      if (v.canPlayType('application/vnd.apple.mpegurl')) { v.src = url; parti(); } else carica(v, s, false);
      return;
    }
    const h = new Hls({
      capLevelToPlayerSize: true, // non più pixel di quanti ne mostra il riquadro
      abrEwmaDefaultEstimate: 6_000_000, // parte supponendo una rete buona: niente avvio a 240p
      maxBufferLength: 30,
    });
    hls = h;
    h.on(Hls.Events.ERROR, (_e, dati) => { if (dati.fatal && hls === h) carica(v, s, false); });
    h.loadSource(url); h.attachMedia(v); parti();
  }).catch(() => carica(v, s, false));
}

function apri() {
  void import('hls.js').catch(() => {}); // il lettore arriva mentre si sceglie il video
  dialogo ??= monta();
  spotAperto = true;
  if (!dialogo.open) { dialogo.showModal(); avvisa(true); }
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
