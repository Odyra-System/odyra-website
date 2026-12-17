// Cielo notturno a gradiente con un filo di luce ciano all'orizzonte, e riflessi d'ambiente per i materiali.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function montaCielo(scena: THREE.Scene, renderer: THREE.WebGLRenderer) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      alto: { value: new THREE.Color(0x020815) },
      orizzonte: { value: new THREE.Color(0x0e2a5a) },
      bagliore: { value: new THREE.Color(0x1f6f9a) },
    },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 alto, orizzonte, bagliore; varying vec3 vP;
      void main(){ float h = clamp(vP.y, -0.2, 1.0);
        vec3 c = mix(orizzonte, alto, smoothstep(0.0, 0.55, h));
        c += bagliore * 0.35 * exp(-abs(h) * 14.0);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), mat);
  cielo.name = 'cielo';
  cielo.frustumCulled = false;
  cielo.renderOrder = -1;
  // segue la telecamera: sempre dentro il piano di taglio lontano
  cielo.onBeforeRender = (_r, _s, cam) => { cielo.position.copy(cam.position); cielo.updateMatrixWorld(); };
  scena.add(cielo);
  scena.background = null;
  const pm = new THREE.PMREMGenerator(renderer);
  scena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scena.environmentIntensity = 0.14;
  pm.dispose();
  return cielo;
}
