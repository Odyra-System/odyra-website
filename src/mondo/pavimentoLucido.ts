// Pavimento lucido: un riflesso vero (la scena vista dal basso) sommato sopra il pavimento del modello.
// Il riflesso è sfocato, più forte di taglio e più debole guardando in giù, come su una resina scura.
// Costa un secondo disegno della scena, quindi si accende solo dove il profilo lo permette;
// altrove resta il pavimento normale con il riflesso dell'ambiente (più finto, ma gratis).
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

// acceso o spento secondo il profilo grafico (main.ts lo aggiorna quando il profilo cambia)
export const statoRiflessi = { attivi: false };

export interface Zona { x: number; z: number; r: number } // cerchi dove il riflesso non va (es. tappeti)

const shader = {
  name: 'PavimentoLucido',
  uniforms: {
    color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null },
    forza: { value: 0.5 }, passo: { value: new THREE.Vector2(1 / 1024, 1 / 576) },
    zone: { value: [new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 0, -1)] },
  },
  vertexShader: /* glsl */`
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    varying vec3 vMondo;
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      vec4 m = modelMatrix * vec4(position, 1.0);
      vMondo = m.xyz;
      gl_Position = projectionMatrix * viewMatrix * m;
    }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float forza;
    uniform vec2 passo;
    uniform vec3 zone[4];
    varying vec4 vUv;
    varying vec3 vMondo;
    void main() {
      for (int i = 0; i < 4; i++) {
        if (zone[i].z > 0.0 && distance(vMondo.xz, zone[i].xy) < zone[i].z) discard;
      }
      vec2 uv = vUv.xy / vUv.w;
      vec3 c = vec3(0.0);
      // sfocatura allungata in verticale (3 x 7 punti): le luci diventano strisce morbide, come sulla resina
      for (int x = -1; x <= 1; x++) for (int y = -3; y <= 3; y++) {
        c += texture2D(tDiffuse, uv + vec2(float(x) * 3.0, float(y) * 7.0) * passo).rgb;
      }
      c /= 21.0;
      vec3 v = normalize(cameraPosition - vMondo);
      float fresnel = mix(0.35, 1.0, pow(1.0 - abs(v.y), 3.0));
      gl_FragColor = vec4(c * forza * fresnel, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

export function pavimentoLucido(larghezza: number, profondita: number, centro: THREE.Vector3,
                                forza = 0.5, zone: Zona[] = []): Reflector {
  const w = 1024, h = 576;
  const r = new Reflector(new THREE.PlaneGeometry(larghezza, profondita), {
    textureWidth: w, textureHeight: h, clipBias: 0.003, shader,
  });
  const mat = r.material as THREE.ShaderMaterial;
  mat.transparent = true; mat.depthWrite = false; mat.blending = THREE.AdditiveBlending;
  mat.uniforms.forza.value = forza;
  mat.uniforms.passo.value.set(1 / w, 1 / h);
  zone.slice(0, 4).forEach((z, i) => mat.uniforms.zone.value[i].set(z.x, z.z, z.r));
  r.rotation.x = -Math.PI / 2;
  r.position.copy(centro);
  r.name = 'pavimento_lucido';
  r.userData.riflesso = true;
  r.visible = statoRiflessi.attivi;
  return r;
}
