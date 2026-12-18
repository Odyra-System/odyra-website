// "Prenota una call" senza lasciare la sede: un pannello di vetro sopra la scena con il calendario
// di prenotazione (Google Calendar, lo stesso del sito in produzione). Il calendario si carica solo all'apertura.
const CALENDARIO = 'https://calendar.google.com/calendar/appointments/schedules/AcZssZ1OY8thmgYsT5ahuiF3XfcvMsWsrHk-qNXZTg8Qc0pqzRI7kZIJuTzbqnSQo-OmBW2-HXcnT7_h?gv=true';

export function montaPrenota() {
  const d = document.createElement('dialog');
  d.className = 'prenota';
  d.setAttribute('aria-labelledby', 'prenota-titolo');
  d.innerHTML = `
    <div class="prenota-testa">
      <div><p class="occhiello">Prenota una call</p>
      <h2 id="prenota-titolo">Trenta minuti, sul vostro gestionale.</h2>
      <p>Vi mostriamo l'agente dal vivo e vi diciamo subito se e come si collega al vostro software.</p></div>
      <button type="button" class="prenota-chiudi" aria-label="Chiudi">✕</button>
    </div>
    <div class="prenota-cal"></div>`;
  document.body.appendChild(d);
  const cal = d.querySelector<HTMLDivElement>('.prenota-cal')!;
  const apri = () => {
    if (!cal.firstChild) {
      const f = document.createElement('iframe');
      f.src = CALENDARIO; f.title = 'Calendario per prenotare una call con Odyra'; f.loading = 'lazy';
      cal.appendChild(f);
    }
    d.showModal();
  };
  d.querySelector('.prenota-chiudi')!.addEventListener('click', () => d.close());
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); // clic fuori dal pannello
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest?.('[data-prenota]');
    if (!a) return;
    e.preventDefault();
    apri();
  });
  if (location.hash === '#prenota') apri();
}
