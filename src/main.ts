// Avvio: se il dispositivo regge il 3D si monta la sede sopra la pagina, altrimenti resta la pagina HTML.
import * as THREE from 'three';
import { Motore } from './core/motore';
import { profiloIniziale, Adattatore } from './core/qualita';
import { costruisciTerra } from './mondo/provvisorio/terra';
import { Ascensore } from './mondo/ascensore';
import { Regista } from './camera/regista';
import { Router } from './nav/router';
import { montaPannelli, mostraSezione } from './ui/pannelli';
import { montaFumetto, dici, presenta, nome } from './ui/fumetto';
import { Voce as LivelloVoce } from './personaggio/voce';
import { Voce } from './voce/voce';
import { Overlay } from './ui/overlay';
import { montaPrenota } from './ui/prenota';
import { montaSpot, apriSpot, ascoltatoriSpot } from './ui/spot';
import { STANZE, stanzaDaPercorso, type IdStanza } from './config/stanze';
import { Robottino, type Stato } from './personaggio/robottino';
import { passoAnimati } from './core/animati';
import { pannelloProva } from './ui/provaRobot';
import { caricaEdificio } from './mondo/edificio';
import { montaCielo } from './mondo/cielo';
import { montaPanorama } from './mondo/panorama';
import { caricaEsterno } from './mondo/esternoCotto';
import { montaSkyline } from './mondo/skyline';
import { caricaReception } from './mondo/reception';
import { caricaReceptionCotta } from './mondo/receptionCotta';
import { statoRiflessi } from './mondo/pavimentoLucido';
import { avanzamento, chiudiCaricamento } from './ui/caricamento';

const parametri = new URLSearchParams(location.search);
// assegnata da montaVoce: fa partire la voce da sola (primo gesto, ingresso nell'edificio)
let avviaDaSola: (stanza?: string) => void = () => {};

// nomi dei robot di ogni piano (gli stessi dei prompt dell'agente)
const ROBOT: Record<string, string> = { reception: 'Vera', soluzioni: 'Leo', partner: 'Nina', tecnologia: 'Max', casi: 'Gaia' };


async function avvia() {
  if (parametri.has('senza3d')) { chiudiCaricamento(true); return; }
  const prova = document.createElement('canvas');
  const gl = prova.getContext('webgl2');
  if (!gl) { chiudiCaricamento(true); return; } // nessun WebGL 2: pagina normale

  const profilo = profiloIniziale(gl);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  document.documentElement.classList.add('con-3d');
  statoRiflessi.attivi = profilo.riflessi;
  const motore = new Motore(document.getElementById('scena')!, profilo);
  ascoltatoriSpot.push((aperto) => { motore.sospeso = aperto; }); // video aperto: il 3D si ferma e lascia la scheda video al video
  const { scena } = motore;

  const cielo = montaCielo(scena, motore.renderer);
  // il panorama della città fa parte della prima inquadratura: il caricamento lo aspetta (al massimo 8 s)
  const pPanorama = Promise.race([montaPanorama(scena, cielo).catch(() => {}), new Promise((r) => setTimeout(r, 8000))]);
  // skyline di Milano (panorami AI su archi lontani): tolto il 17/12, a Riccardo non piace. Si riattiva con ?skyline
  if (new URLSearchParams(location.search).has('skyline')) montaSkyline(scena, -148).then(() => motore.richiediRender()).catch(() => {});
  scena.fog = new THREE.Fog(0x0b1f44, 160, 420);
  scena.add(new THREE.HemisphereLight(0xcfe2ff, 0x1a2335, 0.75));
  const sole = new THREE.DirectionalLight(0xfff0dd, 1.6);
  sole.position.set(30, 50, 35);
  sole.castShadow = true;
  sole.shadow.mapSize.set(2048, 2048);
  Object.assign(sole.shadow.camera, { left: -45, right: 45, top: 80, bottom: -15, near: 1, far: 200 });
  scena.add(sole);

  const terra = costruisciTerra();
  scena.add(terra.gruppo);
  const ascensore = await Ascensore.crea();
  scena.add(ascensore.gruppo);

  const ui = new Overlay();
  montaPrenota();
  montaSpot();
  const regista = new Regista(motore, terra, ascensore, ui, Number(parametri.get('lento') ?? 0));
  ui.suSalta = () => regista.salta();
  regista.suArrivo = () => {
    const h1 = document.querySelector<HTMLElement>('main h1');
    if (h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); }
  };
  new Router(regista);
  const arrivo0 = regista.suArrivo;
  regista.suArrivo = (id) => {
    arrivo0?.(id);
    montaPannelli(); // ogni piano ha i suoi pannelli a sezioni (l'esterno no: non fa niente)
    if (id === 'esterno') { void voce.ferma(); return; } // fuori dall'edificio non parla nessuno
    void voce.piano(id); // prima di tutto: se la voce parte adesso, parte già col robot di questo piano
    if (voce.attiva) nome(ROBOT[id] ?? 'Vera'); // la voce è collegata: cambia chi parla, il testo arriva dalla voce
    else {
      presenta(ROBOT[id] ?? 'Vera');
      avviaDaSola(id); // entri dall'esterno con un clic già fatto: il robot ti saluta appena arrivi
    }
  };

  // receptionist: dietro il banco, ti segue con lo sguardo; quando vai a un altro piano indica l'ascensore
  Robottino.sguardo = motore.camera.position;
  // Si aspetta solo ciò che si vede alla prima inquadratura. Chi arriva dalla home vede l'esterno:
  // la reception (3 MB) si carica dopo, mentre legge, e prima di arrivarci col volo.
  const partenza = stanzaDaPercorso(location.pathname);
  // il piano d'arrivo parte subito, insieme al resto (prima aspettava robot ed edificio)
  if (STANZE[partenza].piano > 0) void regista.caricaPiano(STANZE[partenza].piano).catch(() => {});
  // la reception si scarica subito solo se è la prima inquadratura; altrimenti dopo, a sede già visibile,
  // per non rubare banda a ciò che si vede (aperto su un piano prima aspettava anche i suoi 3 MB)
  let partiReception!: () => void;
  const viaReception = partenza === 'reception' ? Promise.resolve() : new Promise<void>((r) => { partiReception = r; });
  const pReception = viaReception.then(() => parametri.has('vecchia') ? caricaReception() : caricaReceptionCotta()).then(async (r) => {
    terra.gruppo.add(r);
    await motore.renderer.compileAsync(r, motore.camera, scena); // shader pronti prima di entrare: niente scatto
    motore.richiediRender();
    return r;
  });
  // esterno cotto: quando c'è sostituisce il terreno provvisorio
  const pEsterno = caricaEsterno().then((e) => {
    if (!e) return;
    for (const n of ['terreno', 'terreno-striscia']) { const o = terra.gruppo.getObjectByName(n); if (o) o.visible = false; }
    terra.gruppo.add(e);
    motore.richiediRender();
  });
  const [robot, edificio] = await Promise.all([Robottino.crea(motore.renderer, 0.55), caricaEdificio(), partenza === 'esterno' ? pEsterno : partenza === 'reception' ? pReception : null]);
  terra.gruppo.add(edificio);
  regista.attesaTerra = pReception;
  let terraPronta = false;
  void pReception.then(() => { terraPronta = true; });
  robot.gruppo.position.set(-4, 1.8, -2.5);
  robot.ridotto = regista.movimentoRidotto;
  robot.bersaglio = motore.camera.position;
  terra.gruppo.add(robot.gruppo);
  const ASCENSORE = new THREE.Vector3(0, 1.6, -1.5); // davanti all'ascensore: si gira di tre quarti, senza voltare le spalle
  let fineGuida = 0;
  let suFotoRobot: ((dt: number) => void) | null = null;
  robot.prePasso = (dt) => {
    if (fineGuida && performance.now() > fineGuida) { fineGuida = 0; robot.stato = 'riposo'; robot.bersaglio = motore.camera.position; }
    suFotoRobot?.(dt);
  };
  const svegliaRobot = () => motore.aggiungi(passoAnimati); // robottini, schermi, ologrammi visibili
  const impostaStato = (s: Stato) => {
    fineGuida = 0;
    robot.stato = s;
    robot.bersaglio = s === 'guida' ? ASCENSORE : motore.camera.position;
    svegliaRobot();
  };
  regista.suPartenza = (_da, a) => {
    if (regista.piano === 0 && STANZE[a].piano > 0) {
      robot.stato = 'guida'; robot.bersaglio = ASCENSORE; fineGuida = performance.now() + 3500;
    }
    svegliaRobot();
  };
  const arrivo = regista.suArrivo;
  regista.suArrivo = (id) => { arrivo?.(id); svegliaRobot(); };
  if (parametri.has('robot')) suFotoRobot = pannelloProva(robot, svegliaRobot, impostaStato);

  const adattatore = new Adattatore(profilo, (p, dpr) => {
    motore.applicaProfilo(p); motore.impostaDpr(dpr);
    // i riflessi veri costano un secondo disegno: si spengono quando il profilo scende
    statoRiflessi.attivi = p.riflessi;
    motore.scena.traverse((o) => { if (o.userData.riflesso) o.visible = p.riflessi; });
  });
  const tempi: number[] = [];
  let ultimoAgg = 0;
  motore.suFotogramma = (dt) => {
    if (regista.inViaggio || motore.continuo) adattatore.campiona(dt);
    tempi.push(dt); if (tempi.length > 120) tempi.shift();
    const ora = performance.now();
    if (!ui.misure.hidden && ora - ultimoAgg > 250) {
      ultimoAgg = ora;
      const ord = [...tempi].sort((a, b) => a - b);
      const media = tempi.reduce((a, b) => a + b, 0) / tempi.length;
      const i = motore.renderer.info;
      ui.misure.textContent =
        `fps      ${(1000 / media).toFixed(0)}\n` +
        `ms p50   ${ord[Math.floor(ord.length * 0.5)].toFixed(1)}\n` +
        `ms p95   ${ord[Math.floor(ord.length * 0.95)].toFixed(1)}\n` +
        `draw     ${i.render.calls}\n` +
        `triangoli ${i.render.triangles}\n` +
        `geometrie ${i.memory.geometries}\n` +
        `profilo  ${adattatore.profilo.nome}\n` +
        `dpr      ${adattatore.dpr.toFixed(2)}\n` +
        `piano    ${regista.piano}`;
    }
  };
  motore.continuo = parametri.has('continuo');

  avanzamento(90);
  // un clic (o tocco) su uno schermo 3D apre i video del suo piano
  const raggio = new THREE.Raycaster();
  motore.renderer.domElement.addEventListener('click', (e) => {
    const r = motore.renderer.domElement.getBoundingClientRect();
    raggio.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), motore.camera);
    const schermi: THREE.Object3D[] = [];
    scena.traverse((o) => { if (o.userData.spot && o.parent?.visible !== false) schermi.push(o); });
    const h = raggio.intersectObjects(schermi, true)[0];
    let o: THREE.Object3D | null = h?.object ?? null;
    while (o && !o.userData.spot) o = o.parent;
    if (o && o.userData.spot === document.body.dataset.stanza) apriSpot(o.userData.spot);
  });

  await regista.posizionaSubito(partenza);
  avanzamento(94);
  await pPanorama;
  await motore.renderer.compileAsync(scena, motore.camera);
  avanzamento(98);
  svegliaRobot();
  motore.richiediRender();

  // ganci per i test automatici e per le misure
  Object.assign(window, {
    __motore: parametri.has('debug') ? motore : undefined,
    // solo con ?debug: punto e normale della superficie sotto un punto dello schermo (x,y in -1..1)
    __raggio: parametri.has('debug') ? (x: number, y: number) => {
      const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(x, y), motore.camera);
      const h = rc.intersectObjects(scena.children, true).find((i) => i.object.visible && i.face);
      if (!h) return null;
      const n = h.face!.normal.clone().transformDirection(h.object.matrixWorld);
      const loc = (h.object.parent ?? scena).worldToLocal(h.point.clone());
      return { p: h.point.toArray().map((v) => +v.toFixed(2)), n: n.toArray().map((v) => +v.toFixed(2)), nome: h.object.name, loc: loc.toArray().map((v) => +v.toFixed(2)) };
    } : undefined,
    __proietta: parametri.has('debug') ? (x: number, y: number, z: number) => {
      const v = new THREE.Vector3(x, y, z).project(motore.camera);
      return [Math.round((v.x + 1) / 2 * innerWidth), Math.round((1 - v.y) / 2 * innerHeight)];
    } : undefined,
    __sede: {
      stanza: () => regista.stanza,
      piano: () => regista.piano,
      inViaggio: () => regista.inViaggio,
      terraPronta: () => terraPronta,
      profilo: () => ({ nome: adattatore.profilo.nome, dpr: adattatore.dpr }),
      vai: (id: IdStanza) => { if (id in STANZE) document.querySelector<HTMLAnchorElement>(`.destinazioni a[data-stanza="${id}"]`)?.click(); },
      info: () => ({ ...motore.renderer.info.render, ...motore.renderer.info.memory }),
      robot: { stato: () => robot.stato, imposta: impostaStato, livello: () => robot.livello, attivo: () => robot.visibile() },
    },
  });
  document.documentElement.dataset.pronto = '1';
  chiudiCaricamento();
  partiReception?.();
}

// Pannelli, fumetto di Vera e voce valgono anche senza 3D (WebGL assente, ?senza3d, errori).
montaPannelli();
montaFumetto();
presenta(ROBOT[stanzaDaPercorso(location.pathname)] ?? 'Vera'); // aperto direttamente su un piano: c'è il suo robot
const voce = montaVoce();

avvia().catch((e) => {
  console.error(e);
  chiudiCaricamento(true);
  document.documentElement.classList.remove('con-3d'); // qualunque errore: si torna alla pagina normale
});

// Tasto «Parla con me» e campo «Scrivi una domanda»: la voce si collega solo su richiesta del visitatore.
function montaVoce(): Voce {
  const barra = document.querySelector<HTMLElement>('.parla');
  const testo = barra?.querySelector<HTMLElement>('.parla-testo');
  const tasto = barra?.querySelector<HTMLButtonElement>('.parla-tasto');
  const campo = barra?.querySelector<HTMLInputElement>('input');
  if (campo && matchMedia('(max-width: 480px)').matches) campo.placeholder = 'Scrivi qui…'; // sul telefono il campo è corto
  let livello: LivelloVoce | null = null;
  let giaPartita = new URLSearchParams(location.search).has('senzavoce');
  avviaDaSola = (stanza = document.body.dataset.stanza) => {
    if (giaPartita || voce.attiva || !stanza || stanza === 'esterno') return;
    if (!(navigator.userActivation?.hasBeenActive ?? false)) return; // senza un clic l'audio non partirebbe
    giaPartita = true;
    document.documentElement.dataset.vocePartita = stanza; // per i test: dove è partita
    if (voce.disponibile) void voce.avvia(true).catch(() => {});
  };
  campo?.insertAdjacentHTML('afterend', '<button type="button" class="parla-invia" aria-label="Invia la domanda" hidden>➤</button>');
  const invia = barra?.querySelector<HTMLButtonElement>('.parla-invia');
  tasto?.insertAdjacentHTML('afterbegin', '<span class="onda" aria-hidden="true"><u></u><u></u><u></u><u></u><u></u></span>');
  const voce = new Voce({
    vaiAlPiano: (p) => {
      const a = document.querySelector<HTMLAnchorElement>(`.destinazioni a[data-stanza="${CSS.escape(String(p))}"]`);
      a?.click(); return Boolean(a);
    },
    mostraSezione,
    apriCalendario: () => {
      const b = document.querySelector<HTMLElement>('.cta-demo');
      b?.click(); return Boolean(b);
    },
    mostraSpot: (video) => apriSpot(document.body.dataset.stanza ?? '', video),
    stato: (st) => {
      barra?.classList.toggle('attiva', st === 'ascolta' || st === 'parla' || st === 'pensa');
      const chi = ROBOT[document.body.dataset.stanza ?? ''] ?? 'Vera';
      const t = { spenta: 'Parla con me', collego: 'Mi collego…', ascolta: `${chi} ti ascolta`, pensa: `${chi} ci pensa…`, parla: `${chi} parla`, errore: 'Riprova' }[st];
      if (testo) testo.textContent = t;
      Robottino.agente.stato = st === 'ascolta' ? 'ascolta' : st === 'pensa' ? 'pensa' : st === 'parla' ? 'parla' : null;
      if (st === 'errore') dici('Non riesco a collegarmi adesso. Puoi scorrere i pannelli o prenotare una call.', false);
    },
    testo: (t) => dici(t, false),
    traccia: (tr) => {
      livello?.ctx.close().catch(() => {}); livello = null;
      if (!tr) { Robottino.agente.livello = () => 0; return; }
      const l = new LivelloVoce(new AudioContext(), new MediaStream([tr]));
      livello = l; Robottino.agente.livello = (dt) => l.livello(dt);
    },
  });
  ascoltatoriSpot.push((aperto) => void voce.pausa(aperto)); // video aperto: il robot tace e non ascolta
  tasto?.addEventListener('click', () => {
    if (!voce.disponibile) { dici('La voce arriva a brevissimo. Intanto scorri i pannelli con le frecce.', false); return; }
    // dopo una domanda scritta la voce è collegata ma muta: il tasto accende il microfono, non chiude
    if (voce.microfono) void voce.ferma(); else void voce.avvia(true).catch(() => {});
  });
  const manda = () => {
    const q = campo?.value.trim(); if (!q || !campo) return;
    if (!voce.disponibile) { dici('Presto potrai scrivermi qui. Intanto scorri i pannelli con le frecce.', false); return; }
    campo.value = ''; if (invia) invia.hidden = true;
    dici('…', false);
    void voce.scrivi(q).catch(() => dici('Non riesco a rispondere adesso. Puoi scorrere i pannelli o prenotare una call.', false));
  };
  campo?.addEventListener('input', () => { if (invia) invia.hidden = !campo.value.trim(); });
  campo?.addEventListener('keydown', (e) => { if (e.key === 'Enter') manda(); });
  invia?.addEventListener('click', manda);
  // Il robot parte da solo al primo gesto del visitatore dentro l'edificio (i browser non fanno uscire audio
  // prima di un clic). Mai sull'esterno. Una volta sola: se il visitatore la spegne, resta spenta.
  const primoGesto = (e: Event) => {
    if ((e.target as Element | null)?.closest('.parla')) return; // la barra fa da sé
    if (document.body.dataset.stanza === 'esterno') return;       // gesto sull'esterno: aspetta di entrare
    avviaDaSola();
  };
  if (!new URLSearchParams(location.search).has('senzavoce')) addEventListener('pointerdown', primoGesto, true);
  tasto?.addEventListener('click', () => { giaPartita = true; }); // scelta del visitatore: niente più partenze da sole
  return voce;
}
