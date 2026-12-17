// Volume della voce (0..1) da un elemento audio o da una traccia: serve alla bocca del robottino.
// In Fase 3 la sorgente sarà la traccia audio dell'agente LiveKit; qui basta un <audio>.
export class Voce {
  private analisi: AnalyserNode;
  private dati: Float32Array<ArrayBuffer>;
  private valore = 0;

  constructor(readonly ctx: AudioContext, sorgente: HTMLMediaElement | MediaStream) {
    const nodo = sorgente instanceof MediaStream
      ? ctx.createMediaStreamSource(sorgente)
      : ctx.createMediaElementSource(sorgente);
    this.analisi = ctx.createAnalyser();
    this.analisi.fftSize = 1024;
    this.dati = new Float32Array(this.analisi.fftSize);
    nodo.connect(this.analisi);
    if (!(sorgente instanceof MediaStream)) this.analisi.connect(ctx.destination); // si deve sentire
  }

  // attacco rapido, rilascio lento: la bocca non sfarfalla tra una sillaba e l'altra
  livello(dt: number) {
    this.analisi.getFloatTimeDomainData(this.dati);
    let s = 0;
    for (const x of this.dati) s += x * x;
    const rms = Math.sqrt(s / this.dati.length);
    const meta = Math.min(1, Math.max(0, (rms - 0.01) * 6));
    const k = meta > this.valore ? 25 : 8;
    this.valore += (meta - this.valore) * (1 - Math.exp(-k * dt));
    return this.valore;
  }
}
