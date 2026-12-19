// La voce dei robot: si collega a LiveKit SOLO dopo il clic su «Parla con me» (o una domanda scritta).
// Il biglietto (token di 10 minuti) arriva dal servizio su Railway; l'agente muove la pagina con 4 comandi RPC.
import { Room, RoomEvent, Track, type RpcInvocationData, RpcError, type RemoteTrack, type RemoteParticipant } from 'livekit-client';

export type Azioni = {
  vaiAlPiano: (piano: string) => boolean;
  mostraSezione: (sezione: string) => boolean;
  apriCalendario: () => boolean;
  mostraSpot: (video?: string) => boolean;
  stato: (s: 'spenta' | 'collego' | 'ascolta' | 'pensa' | 'parla' | 'errore') => void;
  /** testo di quello che il robot sta dicendo (cresce mentre parla) */
  testo: (t: string) => void;
  /** traccia audio del robot: serve alla bocca */
  traccia: (t: MediaStreamTrack | null) => void;
};

const BIGLIETTO = import.meta.env.VITE_BIGLIETTO_URL as string | undefined;
const AGENTE = 'odyra-sito';
const NON_DISPONIBILE = 2001; // 1400-1599 sono riservati da LiveKit
const ATTESA_AGENTE_MS = 10_000;

const eAgente = (p: RemoteParticipant) => p.isAgent;

export class Voce {
  private room: Room | null = null;
  private collegando: Promise<void> | null = null;
  // piano da cui parte la visita (pagina aperta direttamente su un piano): l'agente prende subito quel robot
  private pianoAttuale = location.pathname.split('/').filter(Boolean)[0] || 'reception';

  private inPausa = false;
  private micPrima = false;

  constructor(private azioni: Azioni) {}

  /** Video aperto: il robot tace e non ascolta (Riccardo 19/12). Chiuso il video, il microfono torna com'era. */
  async pausa(on: boolean) {
    if (on === this.inPausa) return;
    this.inPausa = on;
    for (const el of document.querySelectorAll<HTMLMediaElement>('[data-voce="agente"]')) el.muted = on;
    const lp = this.room?.localParticipant;
    if (!lp) return;
    if (on) {
      this.micPrima = lp.isMicrophoneEnabled;
      if (this.micPrima) await lp.setMicrophoneEnabled(false);
    } else if (this.micPrima) await lp.setMicrophoneEnabled(true);
  }

  get disponibile() { return Boolean(BIGLIETTO); }
  get attiva() { return this.room !== null; }
  get microfono() { return Boolean(this.room?.localParticipant.isMicrophoneEnabled); }

  /** Collega la voce. conMicrofono=false per chi scrive soltanto. */
  async avvia(conMicrofono = true): Promise<void> {
    if (this.room) { if (conMicrofono) await this.room.localParticipant.setMicrophoneEnabled(true); return; }
    if (!this.collegando) this.collegando = this.collega(conMicrofono).finally(() => { this.collegando = null; });
    return this.collegando;
  }

  private async collega(conMicrofono: boolean) {
    if (!BIGLIETTO) throw new Error('voce non configurata');
    this.azioni.stato('collego');
    try {
      // ?voce=<nome> nell'indirizzo della pagina: prova a orecchio delle voci di Vera
      const q = new URLSearchParams();
      const prova = new URLSearchParams(location.search).get('voce');
      if (prova) q.set('voce', prova);
      if (this.pianoAttuale !== 'reception') q.set('piano', this.pianoAttuale); // parte già col robot del piano
      if (!conMicrofono) q.set('saluto', '0'); // parte da una domanda scritta: niente saluto, risponde e basta
      const r = await fetch(q.size ? `${BIGLIETTO}?${q}` : BIGLIETTO, { method: 'POST' });
      if (!r.ok) throw new Error(`biglietto ${r.status}`);
      const { url, token } = await r.json();
      const room = new Room({ adaptiveStream: false });
      this.registra(room);
      room.on(RoomEvent.TrackSubscribed, (t: RemoteTrack) => {
        if (t.kind !== Track.Kind.Audio) return;
        const el = t.attach(); el.dataset.voce = 'agente'; el.muted = this.inPausa; document.body.appendChild(el);
        this.azioni.traccia(t.mediaStreamTrack);
      });
      room.on(RoomEvent.ParticipantAttributesChanged, (_c, p) => {
        const s = p.attributes['lk.agent.state'];
        if (s === 'speaking') this.azioni.stato('parla');
        else if (s === 'thinking') this.azioni.stato('pensa');
        else if (s === 'listening') this.azioni.stato('ascolta');
      });
      // parole del robot in diretta (trascrizione della sua voce): vanno nel fumetto
      room.registerTextStreamHandler('lk.transcription', async (reader, chi) => {
        if (chi.identity === room.localParticipant.identity) return; // le parole del visitatore no
        let testo = '';
        for await (const pezzo of reader) { testo += pezzo; this.azioni.testo(testo); }
      });
      room.on(RoomEvent.Disconnected, () => { this.azioni.traccia(null); if (this.room === room) this.room = null; this.azioni.stato('spenta'); });
      // l'agente se ne va (fine visita, errore): si chiude anche qui, il tasto torna «Parla con me»
      room.on(RoomEvent.ParticipantDisconnected, (p) => { if (eAgente(p)) void this.ferma(); });
      await room.connect(url, token);
      this.room = room;
      if (conMicrofono) await room.localParticipant.setMicrophoneEnabled(true);
      this.azioni.stato('ascolta');
      if (this.pianoAttuale !== 'reception') void this.piano(this.pianoAttuale); // aspetta l'agente da sé
    } catch (e) {
      this.azioni.stato('errore');
      throw e;
    }
  }

  private registra(room: Room) {
    const rpc = (nome: string, fn: (d: Record<string, string>) => boolean | void) =>
      room.registerRpcMethod(nome, async (data: RpcInvocationData) => {
        let d: Record<string, string> = {};
        try { d = JSON.parse(data.payload || '{}'); } catch { /* payload strano: come vuoto */ }
        if (fn(d) === false) throw new RpcError(NON_DISPONIBILE, 'non disponibile qui');
        return 'ok';
      });
    rpc('vai_al_piano', (d) => this.azioni.vaiAlPiano(d.piano));
    rpc('mostra_sezione', (d) => this.azioni.mostraSezione(d.sezione));
    rpc('apri_calendario', () => this.azioni.apriCalendario());
    rpc('mostra_spot', (d) => this.azioni.mostraSpot(typeof d.video === 'string' && d.video ? d.video : undefined));
  }

  /** L'agente entra nella stanza qualche istante dopo il visitatore: lo si aspetta (massimo 10 s). */
  private aspettaAgente(room: Room): Promise<RemoteParticipant | null> {
    const gia = [...room.remoteParticipants.values()].find(eAgente);
    if (gia) return Promise.resolve(gia);
    return new Promise((ok) => {
      const fine = (p: RemoteParticipant | null) => { clearTimeout(t); room.off(RoomEvent.ParticipantConnected, entra); ok(p); };
      const entra = (p: RemoteParticipant) => { if (eAgente(p)) fine(p); };
      const t = setTimeout(() => fine(null), ATTESA_AGENTE_MS);
      room.on(RoomEvent.ParticipantConnected, entra);
    });
  }

  /** Domanda scritta: arriva all'agente come se fosse detta. */
  async scrivi(testo: string) {
    await this.avvia(false);
    const room = this.room; if (!room) return;
    const agente = await this.aspettaAgente(room);
    if (!agente) throw new Error('agente assente');
    await room.localParticipant.sendText(testo, { topic: 'lk.chat', destinationIdentities: [agente.identity] });
  }

  /** La camera è arrivata a un piano: l'agente cambia robot. */
  async piano(piano: string) {
    this.pianoAttuale = piano;
    const room = this.room; if (!room) return;
    const agente = await this.aspettaAgente(room);
    if (!agente || this.pianoAttuale !== piano) return; // nel frattempo la camera è andata altrove
    try {
      await room.localParticipant.performRpc({ destinationIdentity: agente.identity, method: 'agente.piano', payload: JSON.stringify({ piano }) });
    } catch { /* l'agente resta col ruolo di prima: non blocca la visita */ }
  }

  async ferma() { await this.room?.disconnect(); this.room = null; }
}
export { AGENTE };
