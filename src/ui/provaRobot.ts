// Pannello di prova del robottino (si apre con ?robot): stati a mano e una voce finta
// per vedere la bocca seguire l'audio. Non fa parte del sito: serve a valutare il personaggio.
import { STATI, type Robottino, type Stato } from '../personaggio/robottino';
import { Voce } from '../personaggio/voce';

const NOMI: Record<Stato, string> = { riposo: 'Riposo', ascolta: 'Ascolta', pensa: 'Pensa', parla: 'Parla', guida: 'Guida' };

export function pannelloProva(robot: Robottino, sveglia: () => void, suStato: (s: Stato) => void) {
  const box = document.createElement('div');
  box.className = 'prova-robot';
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', 'Prova del robottino');
  const bottoni = new Map<Stato, HTMLButtonElement>();
  const segna = () => { for (const [s, b] of bottoni) b.setAttribute('aria-pressed', String(robot.stato === s)); };
  for (const s of STATI) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = NOMI[s];
    b.addEventListener('click', () => { suStato(s); segna(); sveglia(); });
    bottoni.set(s, b); box.append(b);
  }
  const voce = document.createElement('button');
  voce.type = 'button'; voce.textContent = '▶ Voce di prova';
  let audio: HTMLAudioElement | null = null;
  let analisi: Voce | null = null;
  voce.addEventListener('click', async () => {
    if (!audio) {
      audio = new Audio('/audio/prova-voce.mp3');
      analisi = new Voce(new AudioContext(), audio);
      audio.addEventListener('ended', () => { suStato('riposo'); segna(); });
    }
    await analisi!.ctx.resume();
    audio.currentTime = 0;
    suStato('parla'); segna(); sveglia();
    await audio.play();
  });
  box.append(voce);
  document.body.append(box);
  segna();
  return (dt: number) => { if (analisi && audio && !audio.paused) robot.livello = analisi.livello(dt); else robot.livello = 0; };
}
