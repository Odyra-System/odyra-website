// La voce dei robot: si collega a LiveKit SOLO dopo il clic su «Parla con me» (o una domanda scritta).
// Il biglietto (token di 10 minuti) arriva dal servizio su Railway; l'agente muove la pagina con 4 comandi RPC.
import { Room, RoomEvent, Track, type RpcInvocationData, RpcError, type RemoteTrack } from 'livekit-client';

export type Azioni = {
  vaiAlPiano: (piano: string) => boolean;
  mostraSezione: (sezione: string) => boolean;
  apriCalendario: () => void;
  mostraSpot: () => boolean;
  stato: (s: 'spenta' | 'collego' | 'ascolta' | 'parla' | 'errore') => void;
};

const BIGLIETTO = import.meta.env.VITE_BIGLIETTO_URL as string | undefined;
const AGENTE = 'odyra-sito';

export class Voce {
  private room: Room | null = null;
  private collegando: Promise<void> | null = null;
  private pianoAttuale = 'reception';

  constructor(private azioni: Azioni) {}

  get disponibile() { return Boolean(BIGLIETTO); }
  get attiva() { return this.room !== null; }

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
      const r = await fetch(BIGLIETTO, { method: 'POST' });
      if (!r.ok) throw new Error(`biglietto ${r.status}`);
      const { url, token } = await r.json();
      const room = new Room({ adaptiveStream: false });
      this.registra(room);
      room.on(RoomEvent.TrackSubscribed, (t: RemoteTrack) => {
        if (t.kind === Track.Kind.Audio) { const el = t.attach(); el.dataset.voce = 'agente'; document.body.appendChild(el); }
      });
      room.on(RoomEvent.ParticipantAttributesChanged, (_c, p) => {
        const s = p.attributes['lk.agent.state'];
        if (s === 'speaking') this.azioni.stato('parla');
        else if (s === 'listening' || s === 'thinking') this.azioni.stato('ascolta');
      });
      room.on(RoomEvent.Disconnected, () => { this.room = null; this.azioni.stato('spenta'); });
      await room.connect(url, token);
      this.room = room;
      if (conMicrofono) await room.localParticipant.setMicrophoneEnabled(true);
      this.azioni.stato('ascolta');
      if (this.pianoAttuale !== 'reception') void this.piano(this.pianoAttuale);
    } catch (e) {
      this.azioni.stato('errore');
      throw e;
    }
  }

  private registra(room: Room) {
    const rpc = (nome: string, fn: (d: Record<string, string>) => boolean | void) =>
      room.registerRpcMethod(nome, async (data: RpcInvocationData) => {
        const d = JSON.parse(data.payload || '{}');
        if (fn(d) === false) throw new RpcError(1404, 'non disponibile qui');
        return 'ok';
      });
    rpc('vai_al_piano', (d) => this.azioni.vaiAlPiano(d.piano));
    rpc('mostra_sezione', (d) => this.azioni.mostraSezione(d.sezione));
    rpc('apri_calendario', () => this.azioni.apriCalendario());
    rpc('mostra_spot', () => this.azioni.mostraSpot());
  }

  /** Domanda scritta: arriva all'agente come se fosse detta. */
  async scrivi(testo: string) {
    await this.avvia(false);
    await this.room?.localParticipant.sendText(testo, { topic: 'lk.chat' });
  }

  /** La camera è arrivata a un piano: l'agente cambia robot. */
  async piano(piano: string) {
    this.pianoAttuale = piano;
    const room = this.room; if (!room) return;
    const agente = [...room.remoteParticipants.values()].find((p) => p.isAgent || p.identity.startsWith('agent'));
    if (!agente) return;
    try {
      await room.localParticipant.performRpc({ destinationIdentity: agente.identity, method: 'agente.piano', payload: JSON.stringify({ piano }) });
    } catch { /* l'agente resta col ruolo di prima: non blocca la visita */ }
  }

  async ferma() { await this.room?.disconnect(); this.room = null; }
}
export { AGENTE };
