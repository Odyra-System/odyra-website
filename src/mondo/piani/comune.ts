// Pezzi comuni ai piani: caricamento del modello e sistemazione dei materiali.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Schermo } from '../schermi';
import { registra } from '../../core/animati';

export async function caricaPiano(url: string, nome: string, schermo: 'rete' | 'voce') {
  const g = new THREE.Group();
  g.name = nome;
  const s = (await new GLTFLoader().loadAsync(url)).scene;
  const tela = new Schermo(schermo);
  s.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.receiveShadow = true;
    const mats = (Array.isArray(m.material) ? m.material : [m.material]) as THREE.MeshStandardMaterial[];
    for (const mat of mats) {
      if (mat.name === 'luce_ciano') { mat.emissive.set(0x5ccbf0); mat.emissiveIntensity = 1.1; }
      if (mat.name === 'luce_bianca') { mat.emissive.set(0xeaf4ff); mat.emissiveIntensity = 0.45; }
      if (mat.name === 'schermo_dati') { mat.emissive.set(0xffffff); mat.emissiveMap = tela.tex; mat.emissiveIntensity = 0.9; mat.color.set(0x000000); }
      if (mat.name === 'vetro_facciata') { mat.transparent = true; mat.opacity = 0.3; mat.depthWrite = false; }
      if (mat.name === 'monitor') { mat.emissiveIntensity = 0.6; }
      if (mat.name.startsWith('pavimento')) { mat.roughness = 0.3; mat.envMapIntensity = 0.8; }
    }
  });
  g.add(s);
  const schermoMesh = s.getObjectByName('schermo_dati') ?? s;
  registra(schermoMesh, (dt) => tela.passo(dt));
  return { gruppo: g, scena: s };
}

export function luci(g: THREE.Group, punti: [number, number, number][], colore = 0xffe9d0, forza = 3) {
  for (const [x, y, z] of punti) {
    const l = new THREE.PointLight(colore, forza, 14, 1.8);
    l.position.set(x, y, z);
    g.add(l);
  }
}
