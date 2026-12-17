// Avvio della sede a video (strada scelta il 17/12): gli spostamenti sono video renderizzati in Blender,
// sopra c'è l'HTML della stanza e il robottino 3D vivo. Senza video (o con ?senza3d) resta la pagina HTML.
import * as THREE from 'three';
import { Motore } from './core/motore';
import { profiloIniziale } from './core/qualita';
import { RegistaVideo } from './video/regista';
import { Router } from './nav/router';
import { Overlay } from './ui/overlay';
import { STANZE, INQUADRATURE, stanzaDaPercorso, type IdStanza, type Vec3 } from './config/stanze';
import { Robottino, type Stato } from './personaggio/robottino';
import { passoAnimati } from './core/animati';
import { pannelloProva } from './ui/provaRobot';

const parametri = new URLSearchParams(location.search);
const ASPETTO_VIDEO = 16 / 9;
// Blender (x, y, z in alto) → three (x, y in alto, -z)
const daBlender = (p: Vec3) => new THREE.Vector3(p[0], p[2], -p[1]);

async function avvia() {
  if (parametri.has('senza3d')) return;
  const contenitore = document.getElementById('scena')!;
  document.documentElement.classList.add('con-3d', 'a-video');

  const ui = new Overlay();
  const regista = new RegistaVideo(contenitore, ui);
  ui.suSalta = () => regista.salta();
  new Router(regista);

  // il robottino vive su una tela trasparente sopra il video; senza WebGL 2 la sede funziona lo stesso, senza robot
  const gl = document.createElement('canvas').getContext('webgl2');
  let robot: Robottino | null = null;
  let motore: Motore | null = null;
  const inquadra = (id: IdStanza) => {
    if (!motore) return;
    const q = INQUADRATURE[id];
    const cam = motore.camera;
    cam.position.copy(daBlender(q.pos));
    cam.lookAt(daBlender(q.guarda));
    // il video copre lo schermo (object-fit: cover): se lo schermo è più largo del video, si vede meno in altezza
    const a = innerWidth / innerHeight;
    const meta = THREE.MathUtils.degToRad(q.fov / 2);
    cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(meta) * (a > ASPETTO_VIDEO ? ASPETTO_VIDEO / a : 1)));
    cam.updateProjectionMatrix();
    if (robot) {
      robot.gruppo.visible = !!q.robot;
      if (q.robot) robot.gruppo.position.copy(daBlender(q.robot));
      robot.bersaglio = cam.position;
    }
    motore.richiediRender();
  };

  if (gl) {
    const profilo = { ...profiloIniziale(gl), bagliore: false, ombre: false, riflessi: false };
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    motore = new Motore(contenitore, profilo, true);
    motore.renderer.domElement.classList.add('vivo');
    const { scena } = motore;
    scena.add(new THREE.HemisphereLight(0xcfe2ff, 0x1a2335, 1.1));
    const chiave = new THREE.DirectionalLight(0xffe4c8, 1.4);
    chiave.position.set(-2, 6, 4);
    scena.add(chiave);
    try {
      robot = await Robottino.crea(motore.renderer, 0.55);
      robot.ridotto = regista.movimentoRidotto;
      Robottino.sguardo = motore.camera.position;
      scena.add(robot.gruppo);
    } catch (e) { console.warn('robottino non disponibile', e); }
    addEventListener('resize', () => inquadra(regista.stanza));
  }
  const sveglia = () => motore?.aggiungi(passoAnimati);

  // davanti all'ascensore della reception: il robottino si gira e lo indica prima di partire
  const ASCENSORE = daBlender([0, 7, 1.6]);
  regista.primaDiPartire = async (da, a) => {
    if (!robot || !robot.gruppo.visible) return;
    if (da === 'reception' && STANZE[a].piano > 0) {
      robot.stato = 'guida'; robot.bersaglio = ASCENSORE; sveglia();
      await new Promise((r) => setTimeout(r, 1100));
    }
  };
  regista.suPartenza = () => { if (motore) motore.renderer.domElement.style.opacity = '0'; };
  regista.suArrivo = (id) => {
    inquadra(id);
    if (robot) { robot.stato = 'riposo'; robot.bersaglio = motore!.camera.position; }
    if (motore) motore.renderer.domElement.style.opacity = '1';
    sveglia();
    const h1 = document.querySelector<HTMLElement>('main h1');
    if (h1 && document.documentElement.dataset.pronto) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); }
  };

  const impostaStato = (s: Stato) => {
    if (!robot) return;
    robot.stato = s;
    robot.bersaglio = s === 'guida' ? ASCENSORE : motore!.camera.position;
    sveglia();
  };
  if (robot && parametri.has('robot')) {
    const suFoto = pannelloProva(robot, sveglia, impostaStato);
    robot.prePasso = (dt) => suFoto(dt); // la bocca segue la voce di prova
  }

  await regista.posizionaSubito(stanzaDaPercorso(location.pathname));

  // ganci per i test automatici
  Object.assign(window, {
    __sede: {
      stanza: () => regista.stanza,
      piano: () => regista.piano,
      inViaggio: () => regista.inViaggio,
      vai: (id: IdStanza) => { if (id in STANZE) document.querySelector<HTMLAnchorElement>(`.destinazioni a[data-stanza="${id}"]`)?.click(); },
      robot: robot ? { stato: () => robot!.stato, imposta: impostaStato, livello: () => robot!.livello, attivo: () => robot!.visibile() } : null,
    },
  });
  document.documentElement.dataset.pronto = '1';
}

avvia().catch((e) => {
  console.error(e);
  document.documentElement.classList.remove('con-3d', 'a-video'); // qualunque errore: si torna alla pagina normale
});
