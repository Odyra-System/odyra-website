// Avvio: se il dispositivo regge il 3D si monta la sede sopra la pagina, altrimenti resta la pagina HTML.
import * as THREE from 'three';
import { Motore } from './core/motore';
import { profiloIniziale, Adattatore } from './core/qualita';
import { costruisciTerra } from './mondo/provvisorio/terra';
import { Ascensore } from './mondo/ascensore';
import { Regista } from './camera/regista';
import { Router } from './nav/router';
import { Overlay } from './ui/overlay';
import { STANZE, stanzaDaPercorso, type IdStanza } from './config/stanze';

const parametri = new URLSearchParams(location.search);

async function avvia() {
  if (parametri.has('senza3d')) return;
  const prova = document.createElement('canvas');
  const gl = prova.getContext('webgl2');
  if (!gl) return; // nessun WebGL 2: pagina normale

  const profilo = profiloIniziale(gl);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  document.documentElement.classList.add('con-3d');
  const motore = new Motore(document.getElementById('scena')!, profilo);
  const { scena } = motore;

  scena.background = new THREE.Color(0x0b1f44);
  scena.fog = new THREE.Fog(0x0b1f44, 70, 260);
  scena.add(new THREE.HemisphereLight(0xcfe2ff, 0x1a2335, 1.6));
  const sole = new THREE.DirectionalLight(0xfff0dd, 2.0);
  sole.position.set(30, 50, 35);
  sole.castShadow = true;
  sole.shadow.mapSize.set(2048, 2048);
  Object.assign(sole.shadow.camera, { left: -40, right: 40, top: 45, bottom: -10, near: 1, far: 150 });
  scena.add(sole);

  const terra = costruisciTerra();
  scena.add(terra.gruppo);
  const ascensore = new Ascensore();
  scena.add(ascensore.gruppo);

  const ui = new Overlay();
  const regista = new Regista(motore, terra, ascensore, ui, Number(parametri.get('lento') ?? 0));
  ui.suSalta = () => regista.salta();
  regista.suArrivo = () => {
    const h1 = document.querySelector<HTMLElement>('main h1');
    if (h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); }
  };
  new Router(regista);

  const adattatore = new Adattatore(profilo, (p, dpr) => { motore.applicaProfilo(p); motore.impostaDpr(dpr); });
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

  await regista.posizionaSubito(stanzaDaPercorso(location.pathname));

  // ganci per i test automatici e per le misure
  Object.assign(window, {
    __sede: {
      stanza: () => regista.stanza,
      piano: () => regista.piano,
      inViaggio: () => regista.inViaggio,
      profilo: () => ({ nome: adattatore.profilo.nome, dpr: adattatore.dpr }),
      vai: (id: IdStanza) => { if (id in STANZE) document.querySelector<HTMLAnchorElement>(`.destinazioni a[data-stanza="${id}"]`)?.click(); },
      info: () => ({ ...motore.renderer.info.render, ...motore.renderer.info.memory }),
    },
  });
  document.documentElement.dataset.pronto = '1';
}

avvia().catch((e) => {
  console.error(e);
  document.documentElement.classList.remove('con-3d'); // qualunque errore: si torna alla pagina normale
});
