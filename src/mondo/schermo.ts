// Schermo a parete con l'anteprima muta del video del piano. Il video si scarica solo la prima
// volta che si arriva al piano, gira in loop solo mentre il piano è in scena e la pagina è visibile.
import * as THREE from 'three';
import { spotAperto } from '../ui/spot';

export interface Schermo {
  pos: [number, number, number]; rotY: number; w: number; // larghezza in metri, 16:9
  anteprima: string; poster: string; piano: string;
}

export function aggiungiSchermo(g: THREE.Object3D, s: Schermo) {
  const h = s.w * 9 / 16;
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.08, h + 0.08, 0.05), new THREE.MeshBasicMaterial({ color: 0x05070c }));
  const poster = new THREE.TextureLoader().load(s.poster);
  poster.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: poster, toneMapped: false });
  const tela = new THREE.Mesh(new THREE.PlaneGeometry(s.w, h), mat);
  tela.position.z = 0.03;
  const gruppo = new THREE.Group();
  gruppo.add(cornice, tela);
  gruppo.position.set(...s.pos); gruppo.rotation.y = s.rotY; gruppo.name = 'schermo';
  gruppo.userData.spot = s.piano; // un clic sullo schermo apre i video del piano (main.ts)
  gruppo.translateZ(0.06); // staccato dalla parete
  g.add(gruppo);

  let video: HTMLVideoElement | null = null;
  const controlla = () => {
    const attivo = document.body.dataset.stanza === s.piano && !document.hidden && !spotAperto;
    if (attivo && !video) {
      video = document.createElement('video');
      Object.assign(video, { muted: true, loop: true, playsInline: true, preload: 'auto', src: s.anteprima });
      video.setAttribute('muted', '');
      const t = new THREE.VideoTexture(video);
      t.colorSpace = THREE.SRGBColorSpace;
      video.addEventListener('playing', () => { mat.map = t; mat.needsUpdate = true; }, { once: true });
    }
    if (!video) return;
    if (attivo && video.paused) void video.play().catch(() => {});
    if (!attivo && !video.paused) video.pause();
  };
  setInterval(controlla, 1000);
  document.addEventListener('visibilitychange', controlla);
  controlla();
}
